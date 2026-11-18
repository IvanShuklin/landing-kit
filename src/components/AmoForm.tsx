import { useEffect, useRef, useState } from 'react'
import type { AmoFormConfig } from '../config/types'

const SCRIPT_SRC = 'https://forms.amo-forms.ru/forms/assets/js/amoforms.js'

interface ParamsQueue {
  params?: unknown[]
  setMeta: (p: unknown) => void
}

interface CallQueue {
  (...args: unknown[]): void
  f?: unknown[]
}

interface AmoWindow {
  amo_forms_params?: ParamsQueue
  amo_forms_load?: CallQueue
  amo_forms_loaded?: CallQueue
}

/**
 * То же, что делает первый <script> из кода формы amoCRM:
 * объявляет очереди amo_forms_* и ставит в очередь загрузку формы.
 */
function registerForm({ id, hash, locale = 'ru' }: AmoFormConfig): void {
  const w = window as unknown as AmoWindow

  if (!w.amo_forms_params) {
    const params: ParamsQueue = {
      setMeta(p) {
        params.params = (params.params ?? []).concat([p])
      },
    }
    w.amo_forms_params = params
  }

  if (!w.amo_forms_load) {
    const load: CallQueue = (f) => {
      load.f = (load.f ?? []).concat([f])
    }
    w.amo_forms_load = load
  }
  w.amo_forms_load({ id, hash, locale })

  if (!w.amo_forms_loaded) {
    const loaded: CallQueue = (f, k) => {
      loaded.f = (loaded.f ?? []).concat([[f, k]])
    }
    w.amo_forms_loaded = loaded
  }
}

interface Props {
  form: AmoFormConfig
}

/**
 * Встраивает форму из конструктора amoCRM.
 * Скрипт amoCRM рисует форму рядом со своим тегом <script>, поэтому тег
 * добавляется в контейнер этого компонента. Компонент должен оставаться
 * смонтированным: повторная вставка скрипта форму заново не нарисует.
 */
export function AmoForm({ form }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    const scriptId = `amoforms_script_${form.id}`
    if (!container || document.getElementById(scriptId)) return

    registerForm(form)

    const script = document.createElement('script')
    script.id = scriptId
    script.async = true
    script.charset = 'utf-8'
    script.src = `${SCRIPT_SRC}?${Date.now()}`
    script.onerror = () => setFailed(true)
    container.appendChild(script)
  }, [form])

  return (
    <div className="amo-form">
      <div className="amo-form__container" ref={containerRef} />
      {failed && (
        <p className="lead-form__alert">Не удалось загрузить форму. Обновите страницу или позвоните нам.</p>
      )}
    </div>
  )
}
