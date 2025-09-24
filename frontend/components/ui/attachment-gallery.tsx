"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { ImageIcon, Download, ZoomIn } from "lucide-react"
import Image from "next/image"

interface AttachmentGalleryProps {
  attachments: string[]
}

export function AttachmentGallery({ attachments }: AttachmentGalleryProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  const isImage = (url: string) => {
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(url) || url.includes("placeholder.svg")
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {attachments.map((attachment, index) => (
        <div key={index} className="relative group">
          {isImage(attachment) ? (
            <Dialog>
              <DialogTrigger asChild>
                <div className="relative aspect-square cursor-pointer overflow-hidden rounded-lg border bg-muted">
                  <Image
                    src={attachment || "/placeholder.svg"}
                    alt={`Attachment ${index + 1}`}
                    fill
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <ZoomIn className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </DialogTrigger>
              <DialogContent className="max-w-4xl">
                <div className="relative aspect-video">
                  <Image
                    src={attachment || "/placeholder.svg"}
                    alt={`Attachment ${index + 1}`}
                    fill
                    className="object-contain"
                  />
                </div>
              </DialogContent>
            </Dialog>
          ) : (
            <div className="aspect-square flex flex-col items-center justify-center border rounded-lg bg-muted p-4">
              <ImageIcon className="h-8 w-8 text-muted-foreground mb-2" />
              <span className="text-xs text-center text-muted-foreground">Document {index + 1}</span>
            </div>
          )}

          <Button
            variant="outline"
            size="sm"
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-transparent"
            asChild
          >
            <a href={attachment} download>
              <Download className="h-4 w-4" />
            </a>
          </Button>
        </div>
      ))}
    </div>
  )
}
