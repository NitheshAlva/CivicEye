import azure.functions as func
import json
import logging
import os
from openai import AzureOpenAI
from azure.cosmos import CosmosClient
from datetime import datetime
import uuid
import aiohttp
import asyncio

from azure.search.documents import SearchClient
from azure.core.credentials import AzureKeyCredential
import numpy as np

import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.detach(), encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.detach(), encoding='utf-8')

# Initialize search client
search_client = SearchClient(
    endpoint=os.environ["COGNITIVE_SEARCH_ENDPOINT"],
    index_name="complaints-index",
    credential=AzureKeyCredential(os.environ["COGNITIVE_SEARCH_KEY"])
)

# Initialize clients
azure_openai_client = AzureOpenAI(
    azure_endpoint=os.environ["AZURE_OPENAI_ENDPOINT"],
    api_key=os.environ["AZURE_OPENAI_KEY"],
    api_version="2024-02-15-preview"
)

cosmos_client = CosmosClient.from_connection_string(os.environ["COSMOS_DB_CONNECTION"])
database = cosmos_client.get_database_client("civiceye")
container = database.get_container_client("complaints")

async def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info('Processing complaint AI pipeline request')
    print('Processing complaint AI pipeline request')
    try:
        # Get request data - now expecting complaint_id instead of raw complaint data
        req_body = req.get_json()
        
        if not req_body:
            return func.HttpResponse(
                json.dumps({"error": "No data provided"}),
                status_code=400,
                headers={"Content-Type": "application/json"}
            )
        
        # Extract complaint ID
        complaint_id = req_body.get('complaint_id')
        
        if not complaint_id:
            return func.HttpResponse(
                json.dumps({"error": "complaint_id is required"}),
                status_code=400,
                headers={"Content-Type": "application/json"}
            )
        
        # Step 1: Fetch complaint from Cosmos DB
        try:
            complaint_data = container.read_item(item=complaint_id, partition_key=complaint_id)
            print(f"Retrieved complaint: {complaint_id}")
        except Exception as e:
            logging.error(f"Error fetching complaint {complaint_id}: {str(e)}")
            return func.HttpResponse(
                json.dumps({"error": f"Complaint not found: {complaint_id}"}),
                status_code=404,
                headers={"Content-Type": "application/json"}
            )
        
        # Extract complaint info from DB
        original_description = complaint_data.get('description', '')
        location = complaint_data.get('location', {})
        
        # Extract location details from complaint data (already has lat/lng)
        location_data = {
            "latitude": location.get('lat'),
            "longitude": location.get('lng'), 
            "formatted_address": location.get('address', 'Location not specified')
        }
        
        location_string = location_data["formatted_address"]
        user_name = complaint_data.get('citizen_name', 'Anonymous')
        
        if not original_description:
            return func.HttpResponse(
                json.dumps({"error": "Complaint description is empty"}),
                status_code=400,
                headers={"Content-Type": "application/json"}
            )
        
        # Step 2: Detect and translate complaint if needed
        translation_result = await detect_and_translate(original_description)
        translated_description = translation_result["translated_text"]
        detected_language = translation_result["detected_language"]
        
        # Step 3: Check if complaint is genuine before proceeding
        genuineness_check = await check_complaint_genuineness(translated_description, location_string)
        
        if not genuineness_check["is_genuine"]:
            # Delete the non-genuine complaint from Cosmos DB
            try:
                container.delete_item(item=complaint_id, partition_key=complaint_id)
                logging.info(f"Deleted non-genuine complaint: {complaint_id}")
                print(f"Deleted non-genuine complaint: {complaint_id}")
            except Exception as delete_error:
                logging.error(f"Error deleting complaint {complaint_id}: {str(delete_error)}")
                return func.HttpResponse(
                    json.dumps({"error": f"Error deleting complaint: {str(delete_error)}"}),
                    status_code=500,
                    headers={"Content-Type": "application/json"}
                )
            
            # Return response indicating the complaint was deleted
            return func.HttpResponse(
                json.dumps({
                    "success": True,
                    "complaint_id": complaint_id,
                    "deleted": True,
                    "reason": "Not a genuine civic complaint",
                    "details": genuineness_check["reason"],
                    "confidence": genuineness_check["confidence"],
                    "message": "Complaint has been removed as it was determined not to be a genuine civic issue"
                }),
                status_code=200,
                headers={"Content-Type": "application/json"}
            )
        
        # Step 4: Enhance description with AI (using translated text) - only for genuine complaints
        enhanced_description = await enhance_description(translated_description)
        
        # Step 4: Fetch available departments from backend API
        departments_info = await fetch_departments_from_backend()
        
        # Step 5: Generate embeddings for the complaint (using enhanced English text)
        complaint_embedding = await generate_embeddings(f"{enhanced_description} {location_string}")
        
        # Step 6: Check for similar/duplicate complaints
        duplicate_check = await check_for_duplicates(
            complaint_embedding, 
            enhanced_description, 
            location_data,
            complaint_id  # Exclude current complaint from duplicate check
        )
        if duplicate_check["is_duplicate"]:
            return func.HttpResponse(
                json.dumps({
                    "success": True,
                    "is_duplicate": True,
                    "message": "Similar complaint already exists",
                    "existing_complaint": duplicate_check["existing_complaint"],
                    "similarity_reason": duplicate_check["reason"],
                    "your_description": enhanced_description,
                    "original_language": detected_language,
                    "was_translated": detected_language != "en"
                }),
                status_code=200,
                headers={"Content-Type": "application/json"}
            )
        # Step 7: Route to department
        routing_result = await route_to_department(enhanced_description, location_string,departments_info)
        
        # Step 8: Calculate priority based on keywords
        priority_result = await calculate_priority(enhanced_description, location_string)
        
        # Update location with existing coordinates (no need to geocode)
        updated_complaint_data = {
            **complaint_data,  # Keep existing data including original location
            "original_description": original_description,
            "translated_description": translated_description,
            "enhanced_description": enhanced_description,
            "detected_language": detected_language,
            "was_translated": detected_language != "en",
            "ai_processed": True,
            "ai_processed_at": datetime.utcnow().isoformat(),
            # Add AI routing results
            "assigned_department": routing_result["assigned_department"],
            "department_name": routing_result["department_name"],
            "ai_confidence": routing_result["confidence"],
            "ai_reasoning": routing_result["reasoning"],
            # Add priority
            "priority": priority_result["priority"],
            "priority_score": priority_result["score"],
            "priority_reasoning": priority_result["reasoning"],
            # Add duplicate check results
            "duplicate_check_performed": True,
            "is_potential_duplicate": duplicate_check["is_duplicate"],
            "duplicate_info": duplicate_check.get("existing_complaint") if duplicate_check["is_duplicate"] else None,
            "updated_at": datetime.utcnow().isoformat()
        }
        
        # Add history entry
        if "history" not in updated_complaint_data:
            updated_complaint_data["history"] = []
        
        updated_complaint_data["history"].append({
            "status": "AI Processing Completed",
            "timestamp": datetime.utcnow().isoformat(),
            "note": f"AI processed: Enhanced description, routed to {routing_result['department_name']}, priority: {priority_result['priority']}"
        })
        
        print("Updating complaint in Cosmos DB:", json.dumps({
            "complaint_id": complaint_id,
            "enhanced_description": enhanced_description[:100] + "...",
            "department": routing_result["department_name"],
            "priority": priority_result["priority"]
        }, ensure_ascii=False))
        
        # Update the complaint in Cosmos DB
        container.upsert_item(updated_complaint_data)
        
        # Step 10: Index in Cognitive Search with embeddings
        search_document = {
            "id": complaint_id,
            "enhanced_description": enhanced_description,
            "location": location_string,
            "formatted_address": location_data.get("formatted_address", location_string),
            "created_at": complaint_data.get("created_at", datetime.utcnow().isoformat()) + "Z",
            "embedding": complaint_embedding  # Vector field for semantic search
        }
        
        # Upload document to search index
        try:
            result = search_client.upload_documents([search_document])
            print(f"Search index upload result: ", result)
            logging.info(f"Successfully indexed complaint {complaint_id} in Cognitive Search")
        except Exception as search_error:
            logging.error(f"Error indexing in Cognitive Search: {str(search_error)}")
            print(f"Search indexing error: {str(search_error)}")
        
        # Step 11: Find related complaints for reference
        related_complaints = []
        try:
            similar_complaints = await find_similar_complaints(complaint_embedding, complaint_id, top_k=3)
            if similar_complaints:
                related_complaints = [
                    {
                        "complaint_id": c["complaint_id"],
                        "description": c["description"][:100] + "..." if len(c["description"]) > 100 else c["description"],
                        "similarity_score": c.get("similarity_score", 0)
                    }
                    for c in similar_complaints[:2]  # Show only top 2
                ]
        except Exception as e:
            logging.warning(f"Could not fetch related complaints: {str(e)}")
        
        # Return response
        response = {
            "success": True,
            "complaint_id": complaint_id,
            "processing_results": {
                "original_description": original_description,
                "translated_description": translated_description if detected_language != "en" else None,
                "enhanced_description": enhanced_description,
                "detected_language": detected_language,
                "language_name": get_language_name(detected_language),
                "was_translated": detected_language != "en",
                "location": {
                    "original": location_string,
                    "formatted_address": location_data.get("formatted_address", location_string),
                    "latitude": location_data.get("latitude"),
                    "longitude": location_data.get("longitude")
                },
                "assigned_department": routing_result["department_name"],
                "ai_confidence": routing_result["confidence"],
                "priority": priority_result["priority"],
                "priority_score": priority_result["score"],
                "is_potential_duplicate": duplicate_check["is_duplicate"],
                "duplicate_reason": duplicate_check.get("reason", ""),
                "related_complaints": related_complaints
            },
            "ai_processed_at": datetime.utcnow().isoformat()
        }
        
        return func.HttpResponse(
            json.dumps(response),
            status_code=200,
            headers={"Content-Type": "application/json"}
        )
        
    except Exception as e:
        logging.error(f"Error processing complaint: {str(e)}")
        return func.HttpResponse(
            json.dumps({"error": f"Internal server error: {str(e)}"}),
            status_code=500,
            headers={"Content-Type": "application/json"}
        )

async def calculate_priority(enhanced_description, location):
    """Calculate complaint priority based on keywords and AI analysis"""
    try:
        # High priority keywords
        high_priority_keywords = [
            'water leakage', 'water burst', 'pipe burst', 'flooding', 'sewage overflow',
            'fire hazard', 'electrical hazard', 'live wire', 'gas leak',
            'road accident', 'major pothole', 'bridge damage', 'structure collapse',
            'health emergency', 'toxic', 'contamination', 'hospital', 'school emergency'
        ]
        
        # Medium priority keywords  
        medium_priority_keywords = [
            'street light', 'traffic signal', 'road repair', 'drainage blocked',
            'garbage overflow', 'park maintenance', 'noise pollution',
            'water supply irregular', 'power outage', 'transformer'
        ]
        
        # Low priority keywords
        low_priority_keywords = [
            'garbage not collected', 'street cleaning', 'park bench', 'signage',
            'minor repair', 'cosmetic', 'beautification', 'suggestion'
        ]
        
        description_lower = enhanced_description.lower()
        location_lower = location.lower() if location else ""
        
        # Check for high priority
        high_score = sum(1 for keyword in high_priority_keywords if keyword in description_lower)
        medium_score = sum(1 for keyword in medium_priority_keywords if keyword in description_lower)
        low_score = sum(1 for keyword in low_priority_keywords if keyword in description_lower)
        
        # Use AI for more sophisticated priority assessment
        prompt = f"""You are a civic complaint priority analyzer. Analyze this complaint and assign priority level.

Complaint: "{enhanced_description}"
Location: "{location}"

Priority Guidelines:
- HIGH: Safety hazards, health risks, major infrastructure failure, emergencies
- MEDIUM: Service disruptions, moderate infrastructure issues, quality of life problems
- LOW: Minor maintenance, cosmetic issues, general suggestions

Consider:
1. Safety and health impact
2. Number of people affected
3. Urgency of resolution needed
4. Infrastructure criticality

Respond in JSON format:
{{
    "priority": "HIGH/MEDIUM/LOW",
    "score": 1-10,
    "reasoning": "Brief explanation of priority assignment"
}}"""

        response = azure_openai_client.chat.completions.create(
            model="gpt-35-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=150,
            temperature=0.1
        )
        
        ai_result = json.loads(response.choices[0].message.content)
        
        # Combine keyword-based and AI-based priority
        if high_score > 0 or ai_result["priority"] == "HIGH":
            final_priority = "High"
            final_score = max(8 + high_score, ai_result["score"])
        elif medium_score > 0 or ai_result["priority"] == "MEDIUM":
            final_priority = "Medium" 
            final_score = max(5 + medium_score, ai_result["score"])
        else:
            final_priority = "Low"
            final_score = max(2 + low_score, ai_result["score"])
        
        return {
            "priority": final_priority,
            "score": min(final_score, 10),  # Cap at 10
            "reasoning": f"{ai_result['reasoning']} (Keywords: H:{high_score}, M:{medium_score}, L:{low_score})"
        }
        
    except Exception as e:
        logging.error(f"Error calculating priority: {str(e)}")
        return {
            "priority": "Medium",
            "score": 5,
            "reasoning": "Default priority due to processing error"
        }

async def check_complaint_genuineness(translated_description, location):
    """Check if the complaint is a genuine civic issue using AI analysis"""
    try:
        prompt = f"""You are an expert civic complaint validator. Analyze if this is a genuine civic complaint that should be processed by municipal authorities.

COMPLAINT:
Description: "{translated_description}"
Location: "{location}"

GENUINE CIVIC COMPLAINTS include:
- Infrastructure issues (roads, water, electricity, sewage, etc.)
- Public service failures (garbage collection, street lights, etc.)
- Safety hazards in public spaces
- Environmental issues affecting community
- Public facility maintenance issues
- Traffic/transportation problems

NON-GENUINE COMPLAINTS include:
- Personal disputes between neighbors
- Private property issues (unless affecting public)
- Commercial complaints about businesses
- Spam, gibberish, or meaningless text
- Jokes, tests, or fake submissions
- Requests unrelated to civic services
- Abusive or inappropriate content
- Personal requests that don't involve municipal services

Consider:
1. Is this about a public service or infrastructure?
2. Would this typically be handled by municipal authorities?
3. Does it affect the community or public interest?
4. Is the complaint clear and coherent?
5. Is this a legitimate civic concern?

Respond in JSON format:
{{
    "is_genuine": true/false,
    "confidence": 0-100,
    "reason": "Brief explanation of why this is/isn't a genuine civic complaint",
    "category": "infrastructure/public_service/safety/environment/private_matter/spam/unclear/other"
}}"""

        response = azure_openai_client.chat.completions.create(
            model="gpt-35-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=200,
            temperature=0.1
        )
        
        ai_result = json.loads(response.choices[0].message.content)
        
        # Additional keyword-based checks for obvious spam/fake content
        description_lower = translated_description.lower().strip()
        
        # Check for very short or meaningless content
        if len(description_lower) < 5:
            return {
                "is_genuine": False,
                "confidence": 95,
                "reason": "Complaint too short or meaningless",
                "category": "unclear"
            }
        
        # Check for obvious test/spam patterns
        spam_indicators = [
            'test', 'testing', '123', 'abc', 'asdf', 'qwerty',
            'hello', 'hi', 'nothing', 'no issue', 'fine',
            'spam', 'fake', 'dummy', 'sample'
        ]
        
        if description_lower in spam_indicators or any(
            spam_word == description_lower for spam_word in spam_indicators
        ):
            return {
                "is_genuine": False,
                "confidence": 98,
                "reason": "Appears to be test or spam content",
                "category": "spam"
            }
        
        return {
            "is_genuine": ai_result.get("is_genuine", False),
            "confidence": ai_result.get("confidence", 50),
            "reason": ai_result.get("reason", "AI analysis completed"),
            "category": ai_result.get("category", "other")
        }
        
    except Exception as e:
        logging.error(f"Error checking complaint genuineness: {str(e)}")
        # Default to genuine if check fails (fail-safe approach)
        return {
            "is_genuine": True,
            "confidence": 50,
            "reason": "Genuineness check failed, defaulting to genuine",
            "category": "other"
        }
    """Calculate complaint priority based on keywords and AI analysis"""
    try:
        # High priority keywords
        high_priority_keywords = [
            'water leakage', 'water burst', 'pipe burst', 'flooding', 'sewage overflow',
            'fire hazard', 'electrical hazard', 'live wire', 'gas leak',
            'road accident', 'major pothole', 'bridge damage', 'structure collapse',
            'health emergency', 'toxic', 'contamination', 'hospital', 'school emergency'
        ]
        
        # Medium priority keywords  
        medium_priority_keywords = [
            'street light', 'traffic signal', 'road repair', 'drainage blocked',
            'garbage overflow', 'park maintenance', 'noise pollution',
            'water supply irregular', 'power outage', 'transformer'
        ]
        
        # Low priority keywords
        low_priority_keywords = [
            'garbage not collected', 'street cleaning', 'park bench', 'signage',
            'minor repair', 'cosmetic', 'beautification', 'suggestion'
        ]
        
        description_lower = enhanced_description.lower()
        location_lower = location.lower() if location else ""
        
        # Check for high priority
        high_score = sum(1 for keyword in high_priority_keywords if keyword in description_lower)
        medium_score = sum(1 for keyword in medium_priority_keywords if keyword in description_lower)
        low_score = sum(1 for keyword in low_priority_keywords if keyword in description_lower)
        
        # Use AI for more sophisticated priority assessment
        prompt = f"""You are a civic complaint priority analyzer. Analyze this complaint and assign priority level.

Complaint: "{enhanced_description}"
Location: "{location}"

Priority Guidelines:
- HIGH: Safety hazards, health risks, major infrastructure failure, emergencies
- MEDIUM: Service disruptions, moderate infrastructure issues, quality of life problems
- LOW: Minor maintenance, cosmetic issues, general suggestions

Consider:
1. Safety and health impact
2. Number of people affected
3. Urgency of resolution needed
4. Infrastructure criticality

Respond in JSON format:
{{
    "priority": "HIGH/MEDIUM/LOW",
    "score": 1-10,
    "reasoning": "Brief explanation of priority assignment"
}}"""

        response = azure_openai_client.chat.completions.create(
            model="gpt-35-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=150,
            temperature=0.1
        )
        
        ai_result = json.loads(response.choices[0].message.content)
        
        # Combine keyword-based and AI-based priority
        if high_score > 0 or ai_result["priority"] == "HIGH":
            final_priority = "High"
            final_score = max(8 + high_score, ai_result["score"])
        elif medium_score > 0 or ai_result["priority"] == "MEDIUM":
            final_priority = "Medium" 
            final_score = max(5 + medium_score, ai_result["score"])
        else:
            final_priority = "Low"
            final_score = max(2 + low_score, ai_result["score"])
        
        return {
            "priority": final_priority,
            "score": min(final_score, 10),  # Cap at 10
            "reasoning": f"{ai_result['reasoning']} (Keywords: H:{high_score}, M:{medium_score}, L:{low_score})"
        }
        
    except Exception as e:
        logging.error(f"Error calculating priority: {str(e)}")
        return {
            "priority": "Medium",
            "score": 5,
            "reasoning": "Default priority due to processing error"
        }

async def detect_and_translate(text):
    """Detect language and translate to English if needed using Azure Translator"""
    if not text or not text.strip():
        return {
            "translated_text": text,
            "detected_language": "unknown",
            "confidence": 0.0
        }
    
    try:
        translator_endpoint = os.environ.get("AZURE_TRANSLATOR_ENDPOINT", "https://api.cognitive.microsofttranslator.com")
        translator_key = os.environ["AZURE_TRANSLATOR_KEY"]
        region = os.environ.get("AZURE_TRANSLATOR_REGION", "eastus")
        
        headers = {
            'Ocp-Apim-Subscription-Key': translator_key,
            'Ocp-Apim-Subscription-Region': region,
            'Content-Type': 'application/json',
            'X-ClientTraceId': str(uuid.uuid4())
        }
        
        # First, detect the language
        detect_url = f"{translator_endpoint}/detect?api-version=3.0"
        detect_body = [{"text": text}]
        
        async with aiohttp.ClientSession() as session:
            async with session.post(detect_url, headers=headers, json=detect_body) as response:
                if response.status == 200:
                    detect_result = await response.json()
                    detected_lang = detect_result[0]['language']
                    confidence = detect_result[0]['score']
                    
                    # If already English or confidence too low, return original
                    if detected_lang == 'en' or confidence < 0.5:
                        return {
                            "translated_text": text,
                            "detected_language": detected_lang,
                            "confidence": confidence
                        }
                    
                    # Translate to English
                    translate_url = f"{translator_endpoint}/translate?api-version=3.0&from={detected_lang}&to=en"
                    translate_body = [{"text": text}]
                    
                    async with session.post(translate_url, headers=headers, json=translate_body) as trans_response:
                        if trans_response.status == 200:
                            trans_result = await trans_response.json()
                            translated_text = trans_result[0]['translations'][0]['text']
                            
                            return {
                                "translated_text": translated_text,
                                "detected_language": detected_lang,
                                "confidence": confidence
                            }
        
        # Fallback if translation fails
        return {
            "translated_text": text,
            "detected_language": "unknown",
            "confidence": 0.0
        }
        
    except Exception as e:
        logging.error(f"Error in translation: {str(e)}")
        # Fallback to original text if translation fails
        return {
            "translated_text": text,
            "detected_language": "unknown", 
            "confidence": 0.0
        }

def get_language_name(language_code):
    """Convert language code to readable name"""
    language_names = {
        'hi': 'Hindi (हिंदी)',
        'bn': 'Bengali (বাংলা)',
        'te': 'Telugu (తెలుగు)',
        'mr': 'Marathi (मराठी)',
        'ta': 'Tamil (தமிழ்)',
        'ur': 'Urdu (اردو)',
        'gu': 'Gujarati (ગુજરાતી)',
        'kn': 'Kannada (ಕನ್ನಡ)',
        'ml': 'Malayalam (മലയാളം)',
        'pa': 'Punjabi (ਪੰਜਾਬੀ)',
        'or': 'Odia (ଓଡ଼ିଆ)',
        'as': 'Assamese (অসমীয়া)',
        'mai': 'Maithili (मैथिली)',
        'sa': 'Sanskrit (संस्कृत)',
        'ne': 'Nepali (नेपाली)',
        'si': 'Sinhala (සිංහල)',
        'my': 'Burmese (မြန်မာ)',
        'en': 'English',
        'unknown': 'Unknown Language'
    }
    return language_names.get(language_code, f'Language ({language_code})')

async def enhance_description(translated_description):
    """Use Azure OpenAI to enhance complaint description"""
    try:
        prompt = f"""You are a civic complaint processor. Transform this citizen complaint into a clear, professional, and actionable description while preserving all important details.

Complaint: "{translated_description}"

Requirements:
- Keep the core issue and location
- Make it professional and clear
- Fix grammar and spelling
- Standardize terminology
- Maximum 100 words

Enhanced description:"""

        response = azure_openai_client.chat.completions.create(
            model="gpt-35-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=150,
            temperature=0.3
        )
        
        return response.choices[0].message.content.strip()
    except Exception as e:
        logging.error(f"Error enhancing description: {str(e)}")
        return translated_description  # Fallback to translated text

async def fetch_departments_from_backend():
    """Fetch available departments from the backend API"""
    try:
        # Get backend API endpoint from environment variables
        backend_endpoint = os.environ.get("BACKEND_API_ENDPOINT", "http://localhost:8000")
        departments_url = f"{backend_endpoint}/api/departments"
        
        async with aiohttp.ClientSession() as session:
            async with session.get(departments_url, timeout=aiohttp.ClientTimeout(total=30)) as response:
                if response.status == 200:
                    departments = await response.json()
                    
                    # Transform to the format expected by AI routing
                    departments_info = []
                    for dept in departments:
                        dept_info = {
                            "id": dept.get("id", ""),
                            "name": dept.get("name", ""),
                            "description": dept.get("description", ""),
                            "keywords": ", ".join(dept.get("keywords", [])) if dept.get("keywords") else ""
                        }
                        departments_info.append(dept_info)
                    
                    return departments_info
        
        # Fallback departments if API call fails
        logging.warning("Failed to fetch departments from backend, using fallback")
        return get_fallback_departments()
        
    except Exception as e:
        logging.error(f"Error fetching departments from backend: {str(e)}")
        return get_fallback_departments()

def get_fallback_departments():
    """Fallback departments if backend API is unavailable"""
    return [
        {
            "id": "water",
            "name": "Water Department",
            "description": "Handles water supply, leakage, pipeline issues, drainage, sewage",
            "keywords": "water, leakage, pipeline, shortage, tank, supply, drainage, sewage, flooding, manhole"
        },
        {
            "id": "roads",
            "name": "Roads & Infrastructure", 
            "description": "Handles roads, potholes, street maintenance, traffic signals, footpaths",
            "keywords": "road, pothole, street, traffic, signal, footpath, maintenance, repair, construction"
        },
        {
            "id": "electricity",
            "name": "Electricity Board",
            "description": "Handles power outages, street lights, electrical issues, transformers",
            "keywords": "electricity, power, outage, streetlight, transformer, electrical, cable, pole"
        },
        {
            "id": "waste",
            "name": "Waste Management",
            "description": "Handles garbage collection, waste disposal, cleanliness issues", 
            "keywords": "garbage, waste, trash, cleanliness, disposal, collection, dustbin, sweeping"
        },
        {
            "id": "parks",
            "name": "Parks & Recreation",
            "description": "Handles parks, gardens, playgrounds, public spaces maintenance",
            "keywords": "park, garden, playground, trees, greenery, recreation, lawn, bench"
        },
        {
            "id": "general",
            "name": "General Administration",
            "description": "Handles general civic issues that don't fit other categories",
            "keywords": "general, administration, misc, other, documentation, permits"
        }
    ]

async def generate_embeddings(text):
    """Generate embeddings using Azure OpenAI for semantic search"""
    try:
        response = azure_openai_client.embeddings.create(
            model="text-embedding-ada-002",  # Make sure this deployment exists
            input=text
        )
        
        embedding = response.data[0].embedding
        return embedding
        
    except Exception as e:
        logging.error(f"Error generating embeddings: {str(e)}")
        # Return a default embedding vector (1536 dimensions for ada-002)
        return [0.0] * 1536

async def route_to_department(enhanced_description, location, departments_info):
    """Use Azure OpenAI to intelligently route complaint to department using dynamic department data"""
    try:
        if not departments_info:
            departments_info = get_fallback_departments()

        prompt = f"""You are an expert civic complaint router. Analyze this complaint and determine the most appropriate department.

COMPLAINT:
Description: "{enhanced_description}"
Location: "{location}"

AVAILABLE DEPARTMENTS:
{json.dumps(departments_info, indent=2)}

Instructions:
- Consider the complaint type, urgency, and department expertise
- If multiple departments could handle it, choose the most specialized one
- Provide confidence score (0-100)
- Consider location context if it helps with routing
- Use the exact department "id" from the available departments list

Respond in JSON format:
{{
    "assigned_department": "dept_id",
    "department_name": "Department Name", 
    "confidence": 85,
    "reasoning": "Brief explanation of why this department was chosen"
}}"""

        response = azure_openai_client.chat.completions.create(
            model="gpt-35-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=200,
            temperature=0.1
        )
        
        result = json.loads(response.choices[0].message.content)
        return result
        
    except Exception as e:
        logging.error(f"Error routing complaint: {str(e)}")
        # Fallback routing
        return {
            "assigned_department": "general",
            "department_name": "General Administration",
            "confidence": 50,
            "reasoning": "Auto-assigned due to routing error"
        }

async def check_for_duplicates(complaint_embedding, enhanced_description, location_data, current_complaint_id):
    """Check for duplicate complaints using AI analysis of similar complaints"""
    try:
        # Find similar complaints using vector search (exclude current complaint)
        similar_complaints = await find_similar_complaints(complaint_embedding, current_complaint_id, top_k=5)
        
        if not similar_complaints:
            return {"is_duplicate": False, "existing_complaint": None, "reason": "No similar complaints found"}
        
        # Prepare similar complaints for AI analysis
        similar_complaints_text = ""
        for i, complaint in enumerate(similar_complaints, 1):
            similar_complaints_text += f"""
{i}. Complaint ID: {complaint['complaint_id']}
   Description: {complaint['description']}
    Location: {complaint.get('location', 'N/A')}
    Created At: {complaint.get('created_at', 'N/A')}
   Similarity Score: {complaint.get('similarity_score', 'N/A')}
"""

        # Use AI to determine if this is truly a duplicate
        prompt = f"""You are an expert complaint analyst. Analyze if the new complaint is a duplicate of any existing complaints.

NEW COMPLAINT:
Description: "{enhanced_description}"
Location: Lat {location_data.get('latitude')}, Lng {location_data.get('longitude')}
Address: {location_data.get('formatted_address')}

SIMILAR EXISTING COMPLAINTS:
{similar_complaints_text}

Consider these factors:
1. Are they about the same specific issue/problem?
2. Are they in the same or very nearby location (within ~500m)?
3. Is the existing complaint still active/pending (not resolved)?
4. Are they describing the same infrastructure/object (same pothole, same pipe, etc.)?

IMPORTANT: Only mark as duplicate if it's clearly the SAME issue, not just similar type of problem.

Respond in JSON format:
{{
    "is_duplicate": true/false,
    "duplicate_complaint_id": "complaint_id_if_duplicate_or_null",
    "confidence": 0-100,
    "reason": "Detailed explanation of why it is/isn't a duplicate"
}}"""

        response = azure_openai_client.chat.completions.create(
            model="gpt-35-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=300,
            temperature=0.1
        )
        
        ai_result = json.loads(response.choices[0].message.content)
        
        if ai_result["is_duplicate"] and ai_result["duplicate_complaint_id"]:
            # Find the duplicate complaint details
            duplicate_complaint = next(
                (c for c in similar_complaints if c['complaint_id'] == ai_result["duplicate_complaint_id"]), 
                similar_complaints[0]  # Fallback to first similar complaint
            )
            
            # Get full complaint details from Cosmos DB
            try:
                full_complaint = container.read_item(
                    item=ai_result["duplicate_complaint_id"], 
                    partition_key=ai_result["duplicate_complaint_id"]
                )
            except:
                # Fallback to search result if Cosmos DB lookup fails
                full_complaint = duplicate_complaint
            
            return {
                "is_duplicate": True,
                "existing_complaint": {
                    "complaint_id": full_complaint.get("complaint_id", ai_result["duplicate_complaint_id"]),
                    "description": full_complaint.get("enhanced_description", full_complaint.get("description", "")),
                    "location": full_complaint.get("formatted_address", full_complaint.get("location", "")),
                    "status": full_complaint.get("status", "Unknown"),
                    "department": full_complaint.get("department_name", full_complaint.get("department", "")),
                    "created_at": full_complaint.get("created_at", ""),
                    "user_name": full_complaint.get("citizen_name", "Anonymous")
                },
                "reason": ai_result["reason"],
                "confidence": ai_result["confidence"]
            }
        
        return {
            "is_duplicate": False, 
            "existing_complaint": None, 
            "reason": ai_result["reason"]
        }
        
    except Exception as e:
        logging.error(f"Error checking for duplicates: {str(e)}")
        # On error, proceed with processing (fail-safe)
        return {
            "is_duplicate": False, 
            "existing_complaint": None, 
            "reason": f"Error during duplicate check: {str(e)}"
        }

async def find_similar_complaints(complaint_embedding, exclude_complaint_id, top_k=5):
    """Find similar complaints using vector search"""
    try:
        # Vector search query
        search_results = search_client.search(
            search_text="*",
            vector_queries=[{
                "kind": "vector",
                "vector": complaint_embedding,
                "k": top_k + 1,  # Get one extra in case we need to exclude current
                "fields": "embedding"
            }],
            select=["id", "enhanced_description", "location", "created_at"],
            filter=f"id ne '{exclude_complaint_id}'"  # Exclude current complaint
        )
        
        similar_complaints = []
        for result in search_results:
            if result["id"] != exclude_complaint_id:  # Double check exclusion
                similar_complaints.append({
                    "complaint_id": result["id"],
                    "description": result.get("enhanced_description", ""),
                    "location": result.get("location", ""),
                    "created_at": result.get("created_at", ""),
                    "similarity_score": result["@search.score"]
                })
        
        return similar_complaints[:top_k]  # Return only requested number
        
    except Exception as e:
        logging.error(f"Error finding similar complaints: {str(e)}")
        return []