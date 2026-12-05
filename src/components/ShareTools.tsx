import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { VStack } from '@astryxdesign/core/VStack'
import { Text } from '@astryxdesign/core/Text'
import { useI18n } from '~/lib/i18n'

/** Absolute URL for a path, computed on the client (the origin is unknown during SSR). */
export function useAbsoluteUrl(path: string): string {
  const [url, setUrl] = useState(path)
  useEffect(() => setUrl(new URL(path, window.location.origin).toString()), [path])
  return url
}

export function QrCode({ url, fileName }: { url: string; fileName: string }) {
  const { t } = useI18n()
  const [dataUrl, setDataUrl] = useState<string>()
  useEffect(() => {
    if (!url.startsWith('http')) return
    QRCode.toDataURL(url, { width: 600, margin: 1, errorCorrectionLevel: 'M' }).then(setDataUrl, () => setDataUrl(undefined))
  }, [url])

  return (
    <VStack gap={2} align="start">
      {dataUrl ? <img className="ht-qr" src={dataUrl} alt={url} /> : <div className="ht-qr" />}
      {dataUrl && (
        <a href={dataUrl} download={fileName}>
          {t('admin.downloadQr')}
        </a>
      )}
    </VStack>
  )
}

export function CopyLink({ label, url }: { label: string; url: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  return (
    <VStack gap={1}>
      <Text weight="semibold">{label}</Text>
      <HStack gap={2} align="center">
        <a className="ht-mono" href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
        <Button
          size="sm"
          variant="secondary"
          label={copied ? t('admin.copied') : t('admin.copy')}
          onClick={async () => {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
          }}
        />
      </HStack>
    </VStack>
  )
}

/** Web Share API with clipboard fallback. */
export function ShareButton({ url, title, label }: { url: string; title: string; label: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  return (
    <Button
      variant="primary"
      label={copied ? t('admin.copied') : label}
      onClick={async () => {
        if (navigator.share) {
          try {
            await navigator.share({ title, text: title, url })
            return
          } catch (e) {
            if ((e as Error).name === 'AbortError') return
          }
        }
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
    />
  )
}
