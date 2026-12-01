import { useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import schema from '../fields.json'
import './style.css'

function App() {
  const [values, setValues] = useState<Record<string, string>>({})
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function replaceValues(next: Record<string, string>) {
    setValues(next)
    setResult('')
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setResult('')
    setError('')
    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Prediction failed.')
      setResult(data.prediction === 1 ? 'Heart disease present' : 'Heart disease absent')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Prediction failed.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <header>
        <div className="masthead">
          <h1>Heart Disease Prediction</h1>
          <p>An educational demo using the UCI Cleveland dataset. For learning only.</p>
        </div>
      </header>
      <main>
        <div className="intro">
          <p>Enter patient and test values, or try the example.</p>
          <button className="text-button" type="button" disabled={pending}
            onClick={() => replaceValues(schema.example)}>Fill with example values</button>
        </div>
        <form onSubmit={submit} autoComplete="off">
          {schema.groups.map(({ title, fields }) => (
            <fieldset key={title} disabled={pending}>
              <legend>{title}</legend>
              <div className="grid">
                {fields.map(field => {
                  const { name, label, options, min, step } = field
                  const props = {
                    name, required: true, value: values[name] ?? '',
                    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
                      replaceValues({ ...values, [name]: event.target.value }),
                  }
                  return (
                    <label key={name}>{label}
                      {options ? (
                        <select {...props}>
                          <option value="">Select a value</option>
                          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                      ) : <input {...props} type="number" min={min} step={step} />}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
          <div className="actions">
            <button type="submit" disabled={pending}>{pending ? 'Getting prediction…' : 'Get prediction'}</button>
            <button className="text-button" type="button" disabled={pending}
              onClick={() => replaceValues({})}>Clear form</button>
          </div>
          <div role="status">{result && <p className="result">Model prediction · {result}</p>}</div>
          {error && <p className="result alert" role="alert">{error}</p>}
        </form>
        <footer><a href="https://archive.ics.uci.edu/dataset/45/heart">UCI Cleveland dataset and field definitions</a></footer>
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
