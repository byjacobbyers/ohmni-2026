import { useDocument, useEditDocument, type DocumentHandle } from '@sanity/sdk-react'
import { Checkbox, Flex, Select, Stack, Text, TextArea, TextInput } from '@sanity/ui'
import type { ChangeEvent } from 'react'

/** Small typed field wrappers over useDocument/useEditDocument. */

export function StringField({
  handle,
  path,
  label,
  placeholder,
}: {
  handle: DocumentHandle
  path: string
  label?: string
  placeholder?: string
}) {
  const { data } = useDocument<string | null>({ ...handle, path })
  const edit = useEditDocument<string | null>({ ...handle, path })
  const input = (
    <TextInput
      value={data || ''}
      placeholder={placeholder}
      onChange={(e: ChangeEvent<HTMLInputElement>) => edit(e.currentTarget.value || null)}
    />
  )
  if (!label) return input
  return (
    <Stack space={2}>
      <Text size={1} weight="medium">
        {label}
      </Text>
      {input}
    </Stack>
  )
}

export function TextAreaField({
  handle,
  path,
  label,
  rows = 4,
  placeholder,
}: {
  handle: DocumentHandle
  path: string
  label?: string
  rows?: number
  placeholder?: string
}) {
  const { data } = useDocument<string | null>({ ...handle, path })
  const edit = useEditDocument<string | null>({ ...handle, path })
  const input = (
    <TextArea
      rows={rows}
      value={data || ''}
      placeholder={placeholder}
      onChange={(e: ChangeEvent<HTMLTextAreaElement>) => edit(e.currentTarget.value || null)}
    />
  )
  if (!label) return input
  return (
    <Stack space={2}>
      <Text size={1} weight="medium">
        {label}
      </Text>
      {input}
    </Stack>
  )
}

export function NumberField({
  handle,
  path,
  label,
  min,
  max,
}: {
  handle: DocumentHandle
  path: string
  label: string
  min?: number
  max?: number
}) {
  const { data } = useDocument<number | null>({ ...handle, path })
  const edit = useEditDocument<number | null>({ ...handle, path })
  return (
    <Stack space={2}>
      <Text size={1} weight="medium">
        {label}
      </Text>
      <TextInput
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={typeof data === 'number' ? String(data) : ''}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          const raw = e.currentTarget.value
          if (raw === '') {
            edit(null)
            return
          }
          const num = Number(raw)
          if (!Number.isNaN(num)) edit(num)
        }}
      />
    </Stack>
  )
}

export function BooleanField({
  handle,
  path,
  label,
  description,
}: {
  handle: DocumentHandle
  path: string
  label: string
  description?: string
}) {
  const { data } = useDocument<boolean | null>({ ...handle, path })
  const edit = useEditDocument<boolean | null>({ ...handle, path })
  return (
    <Flex align="flex-start" gap={2}>
      <Checkbox checked={data === true} onChange={() => edit(data !== true)} />
      <Stack space={1}>
        <Text size={1}>{label}</Text>
        {description ? (
          <Text size={0} muted>
            {description}
          </Text>
        ) : null}
      </Stack>
    </Flex>
  )
}

export function DateField({
  handle,
  path,
  label,
}: {
  handle: DocumentHandle
  path: string
  label: string
}) {
  const { data } = useDocument<string | null>({ ...handle, path })
  const edit = useEditDocument<string | null>({ ...handle, path })
  return (
    <Stack space={2}>
      <Text size={1} weight="medium">
        {label}
      </Text>
      <TextInput
        type="date"
        value={data || ''}
        onChange={(e: ChangeEvent<HTMLInputElement>) => edit(e.currentTarget.value || null)}
      />
    </Stack>
  )
}

export function SelectField({
  handle,
  path,
  label,
  options,
  allowEmpty,
}: {
  handle: DocumentHandle
  path: string
  label: string
  options: ReadonlyArray<{ title: string; value: string }>
  allowEmpty?: boolean
}) {
  const { data } = useDocument<string | null>({ ...handle, path })
  const edit = useEditDocument<string | null>({ ...handle, path })
  return (
    <Stack space={2}>
      <Text size={1} weight="medium">
        {label}
      </Text>
      <Select
        value={data || ''}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => edit(e.currentTarget.value || null)}
      >
        {allowEmpty ? <option value="">—</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.title}
          </option>
        ))}
      </Select>
    </Stack>
  )
}
