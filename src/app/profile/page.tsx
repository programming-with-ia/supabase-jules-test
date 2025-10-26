'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useState } from 'react'

export default function ProfilePage() {
  const [token, setToken] = useState<string | null>(null)

  const generateToken = async () => {
    const response = await fetch('/api/token', {
      method: 'POST',
    })
    const data = await response.json()
    setToken(data.token)
  }

  const copyToClipboard = () => {
    if (token) {
      navigator.clipboard.writeText(token)
    }
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">User Profile</h1>
      <div className="mb-4">
        <Button onClick={generateToken}>Generate Token</Button>
      </div>
      {token && (
        <div className="flex items-center space-x-2">
          <Input type="text" value={token} readOnly />
          <Button onClick={copyToClipboard}>Copy</Button>
        </div>
      )}
      <div className="mt-4">
        <a href="/">
          <Button variant="link">Back to Home</Button>
        </a>
      </div>
    </div>
  )
}
