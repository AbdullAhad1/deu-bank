import './LoadingScreen.css'

export default function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="ls-logo-container">
        <img src="/logo.svg" alt="DEU Bank" className="ls-logo" />
        <div className="ls-ring"></div>
      </div>
      <h2 className="ls-title">DEU BANK</h2>
      <p className="ls-subtitle">Banking for a Better Tomorrow</p>
      <div className="ls-dots">
        <span></span><span></span><span></span>
      </div>
    </div>
  )
}
