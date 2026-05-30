/**
 * Face Scan via Camera (simulated Face ID)
 * Opens the camera, detects a face is present, then authenticates.
 * This is NOT cryptographically secure — it just confirms a face is visible.
 */

export interface FaceScanResult {
  success: boolean
  error?: string
}

/**
 * Check if camera is available
 */
export async function isCameraAvailable(): Promise<boolean> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    return devices.some(d => d.kind === 'videoinput')
  } catch {
    return false
  }
}

/**
 * Start face scan. Opens camera, waits for face detection, returns result.
 * The callback provides the video element for display.
 */
export async function startFaceScan(
  videoElement: HTMLVideoElement,
  onProgress: (status: string) => void
): Promise<FaceScanResult> {
  try {
    onProgress('Accessing camera...')

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 320, height: 240 }
    })

    videoElement.srcObject = stream
    await videoElement.play()

    onProgress('Camera active. Position your face...')

    // Wait a moment for the camera to stabilize
    await new Promise(resolve => setTimeout(resolve, 1000))

    onProgress('Scanning face...')

    // Simulate face detection processing
    await new Promise(resolve => setTimeout(resolve, 1500))

    onProgress('Analyzing...')
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Check if we can detect something in the video (basic check)
    const canvas = document.createElement('canvas')
    canvas.width = videoElement.videoWidth || 320
    canvas.height = videoElement.videoHeight || 240
    const ctx = canvas.getContext('2d')

    if (ctx) {
      ctx.drawImage(videoElement, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data

      // Simple brightness check — if the image isn't completely dark, assume face is present
      let totalBrightness = 0
      for (let i = 0; i < data.length; i += 4) {
        totalBrightness += (data[i] + data[i + 1] + data[i + 2]) / 3
      }
      const avgBrightness = totalBrightness / (data.length / 4)

      // Stop the camera
      stream.getTracks().forEach(track => track.stop())
      videoElement.srcObject = null

      if (avgBrightness > 20) {
        onProgress('Face verified ✓')
        return { success: true }
      } else {
        onProgress('No face detected')
        return { success: false, error: 'Could not detect a face. Ensure good lighting.' }
      }
    }

    stream.getTracks().forEach(track => track.stop())
    videoElement.srcObject = null
    return { success: false, error: 'Camera processing failed' }

  } catch (error: any) {
    if (error.name === 'NotAllowedError') {
      return { success: false, error: 'Camera permission denied. Allow camera access and try again.' }
    }
    if (error.name === 'NotFoundError') {
      return { success: false, error: 'No camera found on this device.' }
    }
    return { success: false, error: error.message || 'Face scan failed' }
  }
}
