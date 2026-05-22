import { useState } from 'react'

function App() {
  const [file, setFile] = useState(null)
  const [uploaded, setUploaded] = useState(false)
  const [message, setMessage] = useState('')
  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(false)

  const handleUpload = async () => {
    const formData = new FormData()
    formData.append('file', file)

    const res = await fetch('http://127.0.0.1:8000/upload', {
      method: 'POST',
      body: formData
    })
    const data = await res.json()
    setUploaded(true)
    alert(`Uploaded: ${data.filename} (${data.characters} characters)`)
  }

  const handleChat = async () => {
    setLoading(true)
    setResponse('')

    const res = await fetch('http://127.0.0.1:8000/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    })

    const reader = res.body.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      setResponse(prev => prev + decoder.decode(value))
    }

    setLoading(false)
  }

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">AI Document Q&A</h1>

      <div className="mb-6 border-2 border-dashed border-gray-300 rounded-xl p-6 shadow-sm bg-white hover:border-blue-400 transition-colors">
        <p className="text-sm text-gray-500 mb-3">Upload a PDF or TXT file</p>
        <div className="flex items-center gap-4">
          <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg border border-gray-300 text-sm transition-colors">
            Choose File
            <input type="file" accept=".pdf,.txt" className="hidden" onChange={e => setFile(e.target.files[0])} />
          </label>
          <span className="text-sm text-gray-500">{file ? file.name : 'No file chosen'}</span>
          <button onClick={handleUpload} disabled={!file}
            className="ml-auto bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50 transition-colors">
            Upload
          </button>
        </div>
      </div>

      {uploaded && (
        <div>
          <textarea value={message} onChange={e => setMessage(e.target.value)}
            placeholder="Ask a question about the document..."
            className="w-full border p-3 rounded h-24 mb-3" />
          <button onClick={handleChat} disabled={loading}
            className="bg-green-500 text-white px-4 py-2 rounded disabled:opacity-50">
            {loading ? 'Thinking...' : 'Ask'}
          </button>

          {response && (
            <div className="mt-6 p-4 bg-gray-100 rounded whitespace-pre-wrap">
              {response}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default App
