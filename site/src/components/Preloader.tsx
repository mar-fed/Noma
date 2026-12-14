import mask from '../assets/preloader-mask.svg'
import './Preloader.css'

export default function Preloader({
  progress,
  onOpened,
}: {
  progress: number
  onOpened?: () => void
}) {
  const value = Math.max(0, Math.min(100, Math.round(progress)))

  return (
    <div className="preloader">
      <img
        onAnimationEnd={onOpened}
        className="preloader__mask"
        src={mask}
        alt=""
      />
      <div
        className="preloader__progress"
        role="progressbar"
        aria-label="Loading"
        aria-valuenow={value}
      >
        {value}
        <span className="preloader__percent">%</span>
      </div>
    </div>
  )
}
