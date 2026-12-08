import { useState } from 'react'
import { newId } from '../domain/factory'
import { useLog } from '../state/logContext'

export default function AddExercise({ date }: { date: string }) {
  const { edit } = useLog()
  const [name, setName] = useState('')

  const add = () => {
    if (name.trim() === '') return
    edit(date, { type: 'addExercise', exerciseId: newId(), name })
    setName('')
  }

  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        add()
      }}
    >
      <input
        value={name}
        onChange={(event) => {
          setName(event.target.value)
        }}
        placeholder="Add an exercise (e.g. Face pull)"
        aria-label="New exercise name"
        className="border-line bg-surface focus:border-accent placeholder:text-muted min-h-11 min-w-0 flex-1 rounded-lg border px-3 text-base"
      />
      <button
        type="submit"
        className="border-line bg-surface min-h-11 rounded-lg border px-4 text-[13px] font-semibold"
      >
        Add
      </button>
    </form>
  )
}
