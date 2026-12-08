
import { useRef, useState } from 'react'
import {
  Calendar,
  Camera,
  Check,
  Edit2,
  Mail,
  UserRound,
  X,
} from 'lucide-react'
import Button from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { TextField } from '../components/ui/Form'
import PageHeader from '../components/ui/PageHeader'
import { ROLE_LABEL } from '../auth/roles'
import { useApp } from '../store/context'
import { useAuth } from '../auth/AuthContext'
import { initials } from '../lib/format'

const MAX_AVATAR_BYTES = 200 * 1024
const MAX_SOURCE_BYTES = 10 * 1024 * 1024

export default function Profile() {
  const { profile, updateProfile, toast } = useApp()
  const { session } = useAuth()

  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)

  const fileRef = useRef<HTMLInputElement>(null)

  const startEdit = () => {
    setName(profile.name)
    setEmail(profile.email)
    setError('')
    setEditing(true)
  }

  const save = () => {
    if (!name.trim()) return setError('Name cannot be empty.')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setError('Please enter a valid email address.')
    }

    updateProfile({
      ...profile,
      name: name.trim(),
      email: email.trim(),
    })

    setEditing(false)
  }

  const onAvatar = (file: File | undefined) => {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast('Please choose a valid image file.')
      return
    }

    if (file.size > MAX_SOURCE_BYTES) {
      toast('Please choose an image smaller than 10 MB.')
      return
    }

    setUploading(true)

    const image = new Image()
    const objectUrl = URL.createObjectURL(file)

    image.onload = () => {
      URL.revokeObjectURL(objectUrl)

      try {
        const canvas = document.createElement('canvas')
        const maxDimension = 512

        let scale = Math.min(
          1,
          maxDimension / Math.max(image.naturalWidth, image.naturalHeight),
        )

        let compressedImage = ''

        // Reduce image dimensions and quality until it fits.
        for (let attempt = 0; attempt < 12; attempt++) {
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))

          const context = canvas.getContext('2d')

          if (!context) {
            throw new Error('Could not process image.')
          }

          context.clearRect(0, 0, canvas.width, canvas.height)
          context.drawImage(image, 0, 0, canvas.width, canvas.height)

          for (const quality of [0.85, 0.7, 0.55, 0.4]) {
            compressedImage = canvas.toDataURL('image/jpeg', quality)

            const approximateSize = Math.ceil(
              (compressedImage.length - 'data:image/jpeg;base64,'.length) * 0.75,
            )

            if (approximateSize <= MAX_AVATAR_BYTES) {
              updateProfile({
                ...profile,
                avatar: compressedImage,
              })

              toast('Profile photo updated successfully.')
              setUploading(false)
              return
            }
          }

          scale *= 0.75
        }

        toast('Could not compress this photo. Please try another image.')
      } catch {
        toast('Something went wrong while processing the photo.')
      } finally {
        setUploading(false)
      }
    }

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      setUploading(false)
      toast('Could not load this image. Please try another photo.')
    }

    image.src = objectUrl
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Manage your personal information and account details."
      />

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt="Your avatar"
                className="h-24 w-24 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-soft text-3xl font-semibold text-primary-soft-fg">
                {initials(profile.name)}
              </div>
            )}

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label="Change profile photo"
              className="absolute right-0 bottom-0 rounded-full border border-line bg-surface p-2 text-muted shadow hover:text-fg disabled:cursor-wait disabled:opacity-50"
            >
              <Camera size={15} />
            </button>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                onAvatar(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>

          <div className="text-center sm:text-left">
            <h2 className="text-xl font-bold text-fg">{profile.name}</h2>
            <p className="mt-1 text-sm text-muted">
              {session ? ROLE_LABEL[session.role] : 'Member'}
            </p>
            {uploading && (
              <p className="mt-1 text-xs text-primary">
                Processing photo...
              </p>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-2 sm:ml-auto">
            {!editing && (
              <Button variant="secondary" onClick={startEdit}>
                <Edit2 size={15} aria-hidden /> Edit profile
              </Button>
            )}
          </div>
        </div>

        <div className="mt-8 border-t border-line pt-6">
          <h3 className="mb-5 font-semibold text-fg">
            Personal information
          </h3>

          <div className="grid gap-6 sm:grid-cols-2">
            {editing ? (
              <>
                <TextField
                  label="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />

                <TextField
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </>
            ) : (
              <>
                <Info
                  label="Full name"
                  icon={UserRound}
                  value={profile.name}
                />
                <Info
                  label="Email address"
                  icon={Mail}
                  value={profile.email}
                />
              </>
            )}

            <Info
              label="Member since"
              icon={Calendar}
              value="November 2026"
            />
          </div>

          {error && (
            <p role="alert" className="mt-4 text-sm text-danger-soft-fg">
              {error}
            </p>
          )}

          {editing && (
            <div className="mt-6 flex gap-3">
              <Button onClick={save}>
                <Check size={16} aria-hidden /> Save changes
              </Button>

              <Button
                variant="secondary"
                onClick={() => setEditing(false)}
              >
                <X size={16} aria-hidden /> Cancel
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}

function Info({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: typeof Mail
}) {
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1.5 flex items-center gap-2 text-fg">
        <Icon size={17} className="text-muted" aria-hidden />
        {value}
      </p>
    </div>
  )
}
