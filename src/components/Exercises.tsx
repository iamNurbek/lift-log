import { useLog } from '../state/logContext'
import ExerciseCard from './ExerciseCard'

export default function Exercises({ date }: { date: string }) {
  const { view } = useLog()
  const day = view(date)

  return (
    <>
      {day.type === 'rest' && (
        <p className="text-muted text-sm">
          Rest day. Walk 30 to 45 min and get to 8,000 steps.
        </p>
      )}
      {day.exercises.map((exercise) => (
        <ExerciseCard key={exercise.id} date={date} exercise={exercise} />
      ))}
    </>
  )
}
