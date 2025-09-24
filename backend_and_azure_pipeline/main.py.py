# main.py
import os
import uuid
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from dotenv import load_dotenv
import aiohttp
import asyncio
from typing import Dict, Any
load_dotenv()
import logging



from fastapi import (
    FastAPI, Depends, HTTPException, Request, Response, UploadFile, File, status
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from passlib.context import CryptContext
from jose import jwt, JWTError

# Azure SDKs
from azure.cosmos import CosmosClient, PartitionKey
from azure.storage.blob import BlobServiceClient
from azure.cosmos.exceptions import CosmosResourceNotFoundError, CosmosResourceExistsError

# ---------------------------
# CONFIG (fill these in env)
# ---------------------------
COSMOS_DB_CONNECTION = os.getenv("COSMOS_DB_CONNECTION")
COSMOS_KEY = os.getenv("COSMOS_KEY", "<your-cosmos-key>")
COSMOS_DB = os.getenv("COSMOS_DB", "civiceye")

AZURE_BLOB_CONN_STR = os.getenv("AZURE_BLOB_CONN_STR", "<your-blob-connection-string>")
BLOB_CONTAINER = os.getenv("BLOB_CONTAINER", "attachments")

SECRET_KEY = os.getenv("JWT_SECRET", "supersecret_replace_in_prod")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

COOKIE_NAME = "access_token"  # name of cookie set by backend

AI_PIPELINE_ENDPOINT = os.getenv("AI_PIPELINE_ENDPOINT", "https://your-function-app.azurewebsites.net/api/process-complaint")
AI_PIPELINE_KEY = os.getenv("AI_PIPELINE_KEY", "your-function-key")  # Azure Function key if required
BACKEND_API_ENDPOINT = os.getenv("BACKEND_API_ENDPOINT", "http://localhost:8000")  # For AI pipeline to call back
print("AI_PIPELINE_ENDPOINT:", AI_PIPELINE_ENDPOINT)  # Debugging line to check value

# ---------------------------
# App + CORS
# ---------------------------
app = FastAPI(title="CivicEye API - JWT cookie auth + Cosmos + Blob")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001"],  # Replace with frontend origin in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------
# Utilities: password, JWT
# ---------------------------
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_ctx.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_ctx.verify(plain, hashed)


def create_access_token(user_id: str, role: str, expires_minutes: int = ACCESS_TOKEN_EXPIRE_MINUTES) -> str:
    to_encode = {
        "sub": user_id,
        "role": role,
        "exp": datetime.utcnow() + timedelta(minutes=expires_minutes)
    }
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> Dict[str, Any]:
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])


async def trigger_ai_processing(complaint_id: str) -> Dict[str, Any]:
    """
    Synchronous version that returns result (for when you need to wait)
    """
    try:
        headers = {
            "Content-Type": "application/json"
        }
        
        # Add function key if required
        if AI_PIPELINE_KEY and AI_PIPELINE_KEY != "your-function-key":
            headers["x-functions-key"] = AI_PIPELINE_KEY
        
        payload = {
            "complaint_id": complaint_id
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                AI_PIPELINE_ENDPOINT, 
                json=payload, 
                headers=headers,
                timeout=aiohttp.ClientTimeout(total=120)
            ) as response:
                if response.status == 200:
                    result = await response.json()
                    return {"success": True, "data": result}
                else:
                    error_text = await response.text()
                    logging.error(f"AI pipeline error: {response.status} - {error_text}")
                    return {"success": False, "error": f"AI processing failed: {error_text}"}
    
    except asyncio.TimeoutError:
        logging.error(f"AI pipeline timeout for complaint {complaint_id}")
        return {"success": False, "error": "AI processing timed out"}
    except Exception as e:
        logging.error(f"AI pipeline error for complaint {complaint_id}: {str(e)}")
        return {"success": False, "error": f"AI processing failed: {str(e)}"}
# ---------------------------
# Azure Cosmos DB Setup
# ---------------------------
# print(COSMOS_DB_CONNECTION)  # Debugging line to check value

client = CosmosClient.from_connection_string(COSMOS_DB_CONNECTION)
db = client.create_database_if_not_exists(id=COSMOS_DB)

COMPLAINTS_CONTAINER = "complaints"
DEPARTMENTS_CONTAINER = "departments"
USERS_CONTAINER = "users"

complaints_container = db.create_container_if_not_exists(
    id=COMPLAINTS_CONTAINER,
    partition_key=PartitionKey(path="/complaint_id"),
    # offer_throughput=400
)


departments_container = db.create_container_if_not_exists(
    id=DEPARTMENTS_CONTAINER,
    partition_key=PartitionKey(path="/id"),
    # offer_throughput=400
)

users_container = db.create_container_if_not_exists(
    id=USERS_CONTAINER,
    partition_key=PartitionKey(path="/id"),
    # offer_throughput=400
)

# ---------------------------
# Azure Blob Setup (attachments)
# ---------------------------
blob_service_client = BlobServiceClient.from_connection_string(AZURE_BLOB_CONN_STR)
container_client = blob_service_client.get_container_client(BLOB_CONTAINER)

# Fixed error handling for container creation
try:
    container_client.create_container()
    print(f"Created blob container: {BLOB_CONTAINER}")
except CosmosResourceExistsError:
    print(f"Blob container {BLOB_CONTAINER} already exists")
except Exception as e:
    print(f"Error with blob container setup: {e}")
    # Continue anyway - container might exist or be accessible


def upload_blob_file(file: UploadFile, prefix: str = "") -> str:
    """Upload UploadFile to blob and return its URL."""
    try:
        blob_name = f"{prefix}{uuid.uuid4().hex}_{file.filename}"
        blob_client = container_client.get_blob_client(blob_name)
        # read file content
        data = file.file.read()
        blob_client.upload_blob(data, overwrite=True)
        return blob_client.url
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")


# ---------------------------
# Pydantic schemas
# ---------------------------
class ContactInfo(BaseModel):
    email: Optional[str] = None
    phone: Optional[str] = None


class ComplaintCreate(BaseModel):
    citizen_name: Optional[str] = "Anonymous"
    contact_info: Optional[ContactInfo] = None
    description: str
    location: Optional[dict] = None
    attachments: Optional[List[str]] = None  # URLs (after upload)


class ComplaintStatusUpdate(BaseModel):
    status: str
    note: Optional[str] = None


class ComplaintReassign(BaseModel):
    dept_id: Optional[str] = None


class DepartmentCreate(BaseModel):
    name: str
    description: Optional[str] = None
    keywords: Optional[List[str]] = []
    contact_email: Optional[str] = None
    sla_days: Optional[int] = 7


class UserSignup(BaseModel):
    name: str
    email: str
    password: str
    phone: Optional[str] = None


class UserLogin(BaseModel):
    email: str
    password: str


# ---------------------------
# Auth dependencies
# ---------------------------
async def _get_token_from_request(request: Request) -> Optional[str]:
    """
    Try cookie first, then Authorization header.
    """
    token = None
    if COOKIE_NAME in request.cookies:
        token = request.cookies.get(COOKIE_NAME)
    # fallback to Authorization header
    if not token:
        auth = request.headers.get("Authorization")
        if auth and auth.startswith("Bearer "):
            token = auth.split(" ", 1)[1].strip()
    return token


async def get_current_user_optional(request: Request) -> Optional[Dict[str, Any]]:
    token = await _get_token_from_request(request)
    if not token:
        return None
    try:
        payload = decode_token(token)
        return {"id": payload.get("sub"), "role": payload.get("role")}
    except JWTError:
        return None


async def get_current_user(request: Request) -> Dict[str, Any]:
    token = await _get_token_from_request(request)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    try:
        payload = decode_token(token)
        return {"id": payload.get("sub"), "role": payload.get("role")}
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")


def require_role(role: str):
    async def role_checker(current: Dict[str, Any] = Depends(get_current_user)):
        if current.get("role") != role:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
        return current
    return role_checker


# ---------------------------
# Helper: read user by email / id (FIXED - No more SQL injection)
# ---------------------------
def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    try:
        # Using Cosmos DB's safe query parameters instead of string formatting
        query = "SELECT * FROM c WHERE c.email = @email"
        parameters = [{"name": "@email", "value": email}]
        items = list(users_container.query_items(
            query=query, 
            parameters=parameters, 
            enable_cross_partition_query=True
        ))
        return items[0] if items else None
    except Exception as e:
        print(f"Error fetching user by email: {e}")
        return None


def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    try:
        user = users_container.read_item(item=user_id, partition_key=user_id)
        return user
    except CosmosResourceNotFoundError:
        return None
    except Exception as e:
        print(f"Error fetching user by ID: {e}")
        return None


# ---------------------------
# AUTH: signup, login, logout
# ---------------------------
@app.post("/api/users/signup", status_code=201)
async def user_signup(data: UserSignup):
    try:
        if get_user_by_email(data.email):
            raise HTTPException(status_code=400, detail="Email already exists")
        
        user_id = f"u{uuid.uuid4().hex[:12]}"
        user_doc = {
            "id": user_id,
            "name": data.name,
            "email": data.email,
            "phone": data.phone,
            "password_hash": hash_password(data.password),
            "role": "citizen",
            "created_at": datetime.utcnow().isoformat()
        }
        users_container.create_item(user_doc)
        return {"user_id": user_id, "message": "User created successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"User creation failed: {str(e)}")

@app.get("/api/users/me")
async def users_me(current: Dict[str, Any] = Depends(get_current_user)):
    try:
        user = get_user_by_id(current["id"])
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return {
            "id": user["id"],
            "name": user.get("name"),
            "email": user.get("email"),
            "role": user.get("role", "citizen"),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch current user: {str(e)}")

@app.post("/api/users/login")
async def user_login(data: UserLogin, response: Response):
    try:
        user = get_user_by_email(data.email)
        if not user or not verify_password(data.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        token = create_access_token(user_id=user["id"], role=user["role"])
        # Set cookie (HttpOnly, Secure). Note: Secure=False for development
        response.set_cookie(
            key=COOKIE_NAME,
            value=token,
            httponly=True,
            secure=False,           # set to True for production HTTPS
            samesite="lax",
            max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            path="/"
        )
        return {"message": "Logged in"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")


@app.post("/api/admin/login")   
async def admin_login(data: UserLogin, response: Response):
    try:
        user = get_user_by_email(data.email)
        print( data.password, 1,user["password_hash"])  # Debugging line
        if not user or user.get("role") != "admin" or (data.password != user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid admin credentials")
        token = create_access_token(user_id=user["id"], role=user["role"])
        response.set_cookie(
            key=COOKIE_NAME,
            value=token,
            httponly=True,
            secure=False,           # set to True for production HTTPS
            samesite="lax",
            max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            path="/"
        )
        return {"message": "Admin logged in"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Admin login failed: {str(e)}")


@app.post("/api/users/logout")
async def user_logout(response: Response):
    # delete cookie by setting empty value and max_age=0
    response.delete_cookie(key=COOKIE_NAME, path="/")
    return {"message": "Logged out"}


# ---------------------------
# Attachments upload
# ---------------------------
@app.post("/api/attachments/upload")
async def upload_attachment(file: UploadFile = File(...), prefix: Optional[str] = ""):
    """
    Upload a single file to Azure Blob Storage and return its public URL.
    Frontend should call this endpoint, get the URL(s), and include them in complaint payload.
    """
    url = upload_blob_file(file, prefix=prefix)
    return {"url": url}


# ---------------------------
# Complaints: submit, get, user history
# ---------------------------
@app.post("/api/complaints", status_code=201)
async def submit_complaint(data: ComplaintCreate, current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional)):
    """
    If the user is logged in, complaint.user_id is set. Otherwise owner is null => Anonymous.
    Attachments should be URLs (upload via /api/attachments/upload).
    """
    try:
        complaint_id = f"c{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:6]}"
        now = datetime.utcnow().isoformat()
        user_id = current_user["id"] if current_user else None
        print(current_user)
        
        # Fix the user lookup
        current_user_data = None
        if current_user:
            current_user_data = get_user_by_id(current_user["id"])
            print(current_user_data)

        complaint_doc = {
            "id": complaint_id,
            "complaint_id": complaint_id,   
            "description": data.description,
            "user_id": user_id,
            "citizen_name": current_user_data["name"] if current_user_data else data.citizen_name or "Anonymous",
            "contact_info": {
                "email": current_user_data["email"] if current_user_data else None,
                "phone": current_user_data["phone"] if current_user_data else None
            } if current_user_data else (data.contact_info.dict() if data.contact_info else {}),
            "location": data.location,
            "attachments": data.attachments or [],
            "status": "Pending",
            "priority": "Normal",
            "history": [
                {"status": "Pending", "timestamp": now, "note": "Complaint submitted"}
            ],
            "created_at": now,
            "updated_at": now,
        }
        complaints_container.create_item(complaint_doc)
        
        # FIXED: Properly trigger AI processing in background
        asyncio.create_task(trigger_ai_processing_background(complaint_id))
        
        return {"complaint_id": complaint_id, "status": "Pending", "message": "Complaint submitted successfully"}
    except Exception as e:
        print(f"Error in submit_complaint: {e}")
        raise HTTPException(status_code=500, detail=f"Complaint submission failed: {str(e)}")

async def trigger_ai_processing_background(complaint_id: str):
    """
    Background task to trigger AI processing
    """
    try:
        print(f"Triggering AI processing for complaint: {complaint_id}")
        
        headers = {
            "Content-Type": "application/json"
        }
        
        # Add function key if configured
        if AI_PIPELINE_KEY and AI_PIPELINE_KEY != "your-function-key":
            headers["x-functions-key"] = AI_PIPELINE_KEY
        
        payload = {
            "complaint_id": complaint_id,
            "callback_url": f"{BACKEND_API_ENDPOINT}/api/ai/callback"  # Optional callback
        }
        
        print(f"Making request to: {AI_PIPELINE_ENDPOINT}")
        print(f"Payload: {payload}")
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                AI_PIPELINE_ENDPOINT, 
                json=payload, 
                headers=headers,
                timeout=aiohttp.ClientTimeout(total=120)
            ) as response:
                response_text = await response.text()
                print(f"AI Pipeline Response Status: {response.status}")
                print(f"AI Pipeline Response: {response_text}")
                
                if response.status == 200:
                    print(f"AI processing triggered successfully for {complaint_id}")
                else:
                    print(f"AI pipeline error: {response.status} - {response_text}")
    
    except asyncio.TimeoutError:
        print(f"AI pipeline timeout for complaint {complaint_id}")
    except Exception as e:
        print(f"AI pipeline error for complaint {complaint_id}: {str(e)}")


@app.get("/api/complaints/{complaint_id}")
async def get_complaint(complaint_id: str):
    try:
        doc = complaints_container.read_item(item=complaint_id, partition_key=complaint_id)
        return doc
    except CosmosResourceNotFoundError:
        raise HTTPException(status_code=404, detail="Complaint not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching complaint: {str(e)}")


@app.get("/api/users/me/complaints")
async def get_my_complaints(current: Dict[str, Any] = Depends(get_current_user)):
    try:
        user_id = current["id"]
        # Fixed: Using parameterized query instead of string formatting
        query = "SELECT * FROM c WHERE c.user_id = @user_id ORDER BY c.created_at DESC"
        parameters = [{"name": "@user_id", "value": user_id}]
        items = list(complaints_container.query_items(
            query=query, 
            parameters=parameters, 
            enable_cross_partition_query=True
        ))
        return {"count": len(items), "complaints": items}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching user complaints: {str(e)}")


# ---------------------------
# Departments & Admin endpoints
# ---------------------------
@app.post("/api/departments", dependencies=[Depends(require_role("admin"))], status_code=201)
async def create_department(data: DepartmentCreate):
    try:
        dept_id = f"d{uuid.uuid4().hex[:8]}"
        now = datetime.utcnow().isoformat()
        dept_doc = {
            "id": dept_id,
            "name": data.name,
            "description": data.description,
            "keywords": data.keywords,
            "contact_email": data.contact_email,
            "sla_days": data.sla_days,
            "status": "Active",
            "created_at": now
        }
        departments_container.create_item(dept_doc)
        return {"dept_id": dept_id, "message": "Department created"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Department creation failed: {str(e)}")


@app.get("/api/departments")
async def list_departments():
    try:
        items = list(departments_container.read_all_items())
        return items
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching departments: {str(e)}")


@app.get("/api/departments/{dept_id}/complaints", dependencies=[Depends(require_role("admin"))])
async def get_department_complaints(dept_id: str, status: Optional[str] = None):
    try:
        # Fixed: Using parameterized queries
        if status:
            query = "SELECT * FROM c WHERE c.assigned_dept = @dept_id AND c.status = @status"
            parameters = [
                {"name": "@dept_id", "value": dept_id},
                {"name": "@status", "value": status}
            ]
        else:
            query = "SELECT * FROM c WHERE c.assigned_dept = @dept_id"
            parameters = [{"name": "@dept_id", "value": dept_id}]
            
        items = list(complaints_container.query_items(
            query=query, 
            parameters=parameters, 
            enable_cross_partition_query=True
        ))
        return items
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching department complaints: {str(e)}")


@app.get("/api/departments/uncategorized/complaints", dependencies=[Depends(require_role("admin"))])
async def get_uncategorized_complaints():
    try:
        query = "SELECT * FROM c WHERE IS_NULL(c.assigned_dept) OR c.assigned_dept = ''"
        items = list(complaints_container.query_items(query=query, enable_cross_partition_query=True))
        return items
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching uncategorized complaints: {str(e)}")


@app.patch("/api/complaints/{complaint_id}/status", dependencies=[Depends(require_role("admin"))])
async def update_complaint_status(complaint_id: str, data: ComplaintStatusUpdate):
    try:
        item = complaints_container.read_item(item=complaint_id, partition_key=complaint_id)
        
        now = datetime.utcnow().isoformat()
        item["status"] = data.status
        item.setdefault("history", []).append({"status": data.status, "timestamp": now, "note": data.note})
        item["updated_at"] = now
        
        if data.status.lower() in ("assigned", "in progress", "in_progress", "inprogress"):
            if not item.get("assigned_at"):
                item["assigned_at"] = now
        if data.status.lower() in ("closed", "resolved"):
            item["closed_at"] = now
            
        complaints_container.upsert_item(item)
        return {"message": "Complaint status updated"}
    except CosmosResourceNotFoundError:
        raise HTTPException(status_code=404, detail="Complaint not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Status update failed: {str(e)}")


@app.patch("/api/complaints/{complaint_id}/reassign", dependencies=[Depends(require_role("admin"))])
async def reassign_complaint(complaint_id: str, data: ComplaintReassign):
    try:
        item = complaints_container.read_item(item=complaint_id, partition_key=complaint_id)
        
        now = datetime.utcnow().isoformat()
        old = item.get("assigned_dept")
        item["assigned_dept"] = data.dept_id
        item.setdefault("history", []).append({
            "status": "Reassigned",
            "timestamp": now,
            "note": f"Reassigned from {old} to {data.dept_id}"
        })
        item["updated_at"] = now
        if data.dept_id:
            item["assigned_at"] = now
            
        complaints_container.upsert_item(item)
        return {"message": f"Complaint reassigned to {data.dept_id}"}
    except CosmosResourceNotFoundError:
        raise HTTPException(status_code=404, detail="Complaint not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Reassignment failed: {str(e)}")


@app.get("/api/admin/stats", dependencies=[Depends(require_role("admin"))])
async def admin_stats():
    """
    Basic stats: total complaints, by status, by department (counts).
    For production, consider pre-aggregating or using Azure Synapse/Cosmos Change Feed.
    """
    try:
        all_items = list(complaints_container.read_all_items())
        total = len(all_items)
        by_status = {}
        by_dept = {}
        for it in all_items:
            st = it.get("status", "Unknown")
            by_status[st] = by_status.get(st, 0) + 1
            dept = it.get("assigned_dept") or "Unassigned"
            by_dept[dept] = by_dept.get(dept, 0) + 1
        return {"total_complaints": total, "by_status": by_status, "by_department": by_dept}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stats: {str(e)}")