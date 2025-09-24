"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { Upload, X, ImageIcon } from "lucide-react"

interface FileUploadProps {
  onFilesUploaded: (urls: string[]) => void
  maxFiles?: number
  maxSize?: number // in MB
}

interface UploadedFile {
  name: string
  url: string
  type: string
  size: number
}

export function FileUpload({ onFilesUploaded, maxFiles = 5, maxSize = 10 }: FileUploadProps) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const { toast } = useToast()

  const uploadFiles = async (files: File[]) => {
    setUploading(true)
    setProgress(0)

    try {
      const uploadPromises = files.map(async (file) => {
        const formData = new FormData()
        formData.append("file", file)

        const progressInterval = setInterval(() => {
          setProgress((prev) => Math.min(prev + 10, 90))
        }, 100)

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE ?? ""}/api/attachments/upload`, {
          method: "POST",
          body: formData,
          credentials: "include",
        })

        clearInterval(progressInterval)

        if (!res.ok) {
          throw new Error("Upload failed")
        }
        const data = await res.json()
        return {
          name: file.name,
          url: data.url as string,
          type: file.type,
          size: file.size,
        }
      })

      const results = await Promise.all(uploadPromises)
      setProgress(100)

      const newFiles = [...uploadedFiles, ...results]
      setUploadedFiles(newFiles)
      onFilesUploaded(newFiles.map((f) => f.url))

      toast({
        title: "Files uploaded successfully",
        description: `${files.length} file(s) uploaded.`,
      })
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Please try again.",
        variant: "destructive",
      })
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      // Validate file count
      if (uploadedFiles.length + acceptedFiles.length > maxFiles) {
        toast({
          title: "Too many files",
          description: `Maximum ${maxFiles} files allowed.`,
          variant: "destructive",
        })
        return
      }

      // Validate file sizes
      const oversizedFiles = acceptedFiles.filter((file) => file.size > maxSize * 1024 * 1024)
      if (oversizedFiles.length > 0) {
        toast({
          title: "File too large",
          description: `Maximum file size is ${maxSize}MB.`,
          variant: "destructive",
        })
        return
      }

      uploadFiles(acceptedFiles)
    },
    [uploadedFiles, maxFiles, maxSize, toast],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif"],
      "application/pdf": [".pdf"],
      "text/*": [".txt"],
    },
    disabled: uploading || uploadedFiles.length >= maxFiles,
  })

  const removeFile = (index: number) => {
    const newFiles = uploadedFiles.filter((_, i) => i !== index)
    setUploadedFiles(newFiles)
    onFilesUploaded(newFiles.map((f) => f.url))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50"
        } ${uploading || uploadedFiles.length >= maxFiles ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <input {...getInputProps()} />
        <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        {isDragActive ? (
          <p className="text-primary">Drop the files here...</p>
        ) : (
          <div>
            <p className="text-foreground mb-2">Drag & drop files here, or click to select</p>
            <p className="text-sm text-muted-foreground">Images, PDFs, and text files up to {maxSize}MB each</p>
            <p className="text-xs text-muted-foreground mt-1">
              {uploadedFiles.length}/{maxFiles} files uploaded
            </p>
          </div>
        )}
      </div>

      {uploading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Uploading files...</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Uploaded Files</h4>
          <div className="space-y-2">
            {uploadedFiles.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  {file.type.startsWith("image/") ? (
                    <ImageIcon className="h-5 w-5 text-primary" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-primary" />
                  )}
                  <div>
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(index)}
                  className="text-destructive hover:text-destructive"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
