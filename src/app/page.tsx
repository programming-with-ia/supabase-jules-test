'use client'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Dropzone } from '@/components/ui/dropzone'

interface FileMetadata {
  id: string
  name: string
  size: number
  created_at: string
}

export default function HomePage() {
  const supabase = createClient()
  const [user, setUser] = useState<User | null>(null)
  const [files, setFiles] = useState<FileMetadata[]>([])
  const [totalSize, setTotalSize] = useState(0)

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser()
      setUser(data.user)
    }
    getUser()
  }, [])

  useEffect(() => {
    if (user) {
      getFiles()
    }
  }, [user])

  useEffect(() => {
    const newTotalSize = files.reduce((acc, file) => acc + file.size, 0)
    setTotalSize(newTotalSize)
  }, [files])

  const getFiles = async () => {
    const response = await fetch('/api/files')
    const data = await response.json()
    setFiles(data)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.reload()
  }

  const handleFileDrop = (file: File) => {
    handleFileUpload(file)
  }

  const handleFileUpload = async (file: File) => {
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    })

    const data = await response.json()

    if (!response.ok) {
      alert(data.error)
    } else {
      getFiles()
    }
  }

  const handleDeleteFile = async (fileName: string) => {
    const { error } = await supabase.storage
      .from('user_files')
      .remove([`${user?.id}/${fileName}`])

    if (error) {
      console.error('Error deleting file:', error)
      return
    }

    await supabase
      .from('files')
      .delete()
      .eq('name', fileName)
      .eq('user_id', user?.id)

    getFiles()
  }

  return (
    <div className="container mx-auto p-4">
      {user ? (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-2xl font-bold">Welcome, {user.email}</h1>
            <div>
              <a href="/profile">
                <Button variant="link">Profile</Button>
              </a>
              <Button onClick={handleLogout}>Logout</Button>
            </div>
          </div>
          <div className="mb-4">
            <p className="text-right">
              Storage used: {(totalSize / (1024 * 1024)).toFixed(2)} / 10 MB
            </p>
            <Dropzone onFileDrop={handleFileDrop} />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Size (KB)</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {files.map((file) => (
                <TableRow key={file.id}>
                  <TableCell>{file.name}</TableCell>
                  <TableCell>{(file.size / 1024).toFixed(2)}</TableCell>
                  <TableCell>
                    {new Date(file.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="destructive">Delete</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Are you sure?</DialogTitle>
                        </DialogHeader>
                        <p>
                          This will permanently delete the file.
                        </p>
                        <Button
                          variant="destructive"
                          onClick={() => handleDeleteFile(file.name)}
                        >
                          Delete
                        </Button>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex justify-center items-center h-screen">
          <a href="/login">
            <Button>Login</Button>
          </a>
        </div>
      )}
    </div>
  )
}
