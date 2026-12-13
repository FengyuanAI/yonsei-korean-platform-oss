// Isolate speech dispatch from installed voices or cloud services in CI.
export async function mockSpeech(page) {
  await page.addInitScript(() => {
    window.spoken = []
    window.played = []
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text
      }
    }
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [{ lang: 'ko-KR', localService: true }],
        speak(u) {
          window.spoken.push(u.text)
          window.played.push(['voice', u.rate])
          setTimeout(() => u.onend?.(), 65)
        },
        cancel() {},
      },
    })
  })
}
