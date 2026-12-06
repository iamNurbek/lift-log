import { useLog } from '../state/logContext'
import ExerciseCard from './ExerciseCard'

export default function Exercises({ date }: { date: string }) {
  const { view } = useLog()

  return view(date).exercises.map((exercise) => (
    <ExerciseCard key={exercise.id} date={date} exercise={exercise} />
  ))
}
