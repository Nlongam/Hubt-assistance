import * as XLSX from 'xlsx'
import { DISC_TEMPLATE_ROWS } from '../data/discTemplateData'
import {
  BrainCircuit,
  Download,
  Edit3,
  FileSpreadsheet,
  ListChecks,
  Plus,
  Send,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import './DiscAdminPage.v12.css'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import AdminStatCard from '../components/admin/AdminStatCard'
import AdminModal from '../components/admin/AdminModal'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import StatusPill from '../components/admin/StatusPill'
import {
  apiError,
  createDiscQuestion,
  createDiscTest,
  deleteDiscQuestion,
  deleteDiscTest,
  getDiscQuestions,
  getDiscTests,
  importDiscQuestions,
  updateDiscQuestion,
  updateDiscTest,
} from '../services/adminModulesApi'

const emptyTest = {
  code: 'DISC_HUBT',
  name: 'Bài đánh giá DISC HUBT',
  version: 1,
  description: 'Đánh giá xu hướng hành vi phục vụ tư vấn chọn ngành.',
  scoringMethod: 'DIMENSION_SUM_NORMALIZED',
  durationMinutes: 15,
  status: 'DRAFT',
}

const baseChoices = () =>
  ['D', 'I', 'S', 'C'].map((dimensionCode, index) => ({
    content: '',
    dimensionCode,
    value: 1,
    displayOrder: index + 1,
  }))

const emptyQuestion = () => ({
  content: '',
  questionType: 'SINGLE_CHOICE',
  displayOrder: '',
  required: true,
  status: 'ACTIVE',
  choices: baseChoices(),
})

const HEADER_ALIASES = {
  displayOrder: ['stt', 'displayorder', 'display order', 'thứ tự', 'thu tu'],
  content: ['câu hỏi', 'cau hoi', 'question', 'content', 'nội dung', 'noi dung'],
  d: ['đáp án d', 'dap an d', 'd', 'd choice', 'choice d'],
  dValue: ['điểm d', 'diem d', 'd value', 'dvalue'],
  i: ['đáp án i', 'dap an i', 'i', 'i choice', 'choice i'],
  iValue: ['điểm i', 'diem i', 'i value', 'ivalue'],
  s: ['đáp án s', 'dap an s', 's', 's choice', 'choice s'],
  sValue: ['điểm s', 'diem s', 's value', 'svalue'],
  c: ['đáp án c', 'dap an c', 'c', 'c choice', 'choice c'],
  cValue: ['điểm c', 'diem c', 'c value', 'cvalue'],
  required: ['bắt buộc', 'bat buoc', 'required'],
  status: ['trạng thái', 'trang thai', 'status'],
}

function normalizeHeader(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function getCell(row, key) {
  const aliases = HEADER_ALIASES[key].map(normalizeHeader)
  for (const [rawKey, value] of Object.entries(row)) {
    if (aliases.includes(normalizeHeader(rawKey))) return value
  }
  return ''
}

function parseBool(value, fallback = true) {
  if (value === undefined || value === null || value === '') return fallback
  const normalized = String(value).trim().toLowerCase()
  if (['false', '0', 'no', 'n', 'không', 'khong'].includes(normalized)) return false
  if (['true', '1', 'yes', 'y', 'có', 'co'].includes(normalized)) return true
  return fallback
}

function parseNumber(value, fallback = 1) {
  if (value === undefined || value === null || value === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function parseImportRows(rows) {
  const questions = []
  const errors = []

  rows.forEach((row, index) => {
    const excelRow = index + 2
    const content = String(getCell(row, 'content') ?? '').trim()

    if (!content) {
      const hasAnyValue = Object.values(row).some((v) => String(v ?? '').trim() !== '')
      if (hasAnyValue) errors.push(`Dòng ${excelRow}: thiếu nội dung câu hỏi.`)
      return
    }

    const answers = {
      D: String(getCell(row, 'd') ?? '').trim(),
      I: String(getCell(row, 'i') ?? '').trim(),
      S: String(getCell(row, 's') ?? '').trim(),
      C: String(getCell(row, 'c') ?? '').trim(),
    }

    for (const dimension of ['D', 'I', 'S', 'C']) {
      if (!answers[dimension]) {
        errors.push(`Dòng ${excelRow}: thiếu đáp án ${dimension}.`)
      }
    }

    const displayOrder = parseNumber(getCell(row, 'displayOrder'), index + 1)
    const statusRaw = String(getCell(row, 'status') || 'ACTIVE').trim().toUpperCase()
    const status = ['ACTIVE', 'INACTIVE'].includes(statusRaw) ? statusRaw : 'ACTIVE'

    questions.push({
      content,
      displayOrder,
      questionType: 'SINGLE_CHOICE',
      required: parseBool(getCell(row, 'required'), true),
      status,
      choices: [
        { content: answers.D, dimensionCode: 'D', value: parseNumber(getCell(row, 'dValue'), 1), displayOrder: 1 },
        { content: answers.I, dimensionCode: 'I', value: parseNumber(getCell(row, 'iValue'), 1), displayOrder: 2 },
        { content: answers.S, dimensionCode: 'S', value: parseNumber(getCell(row, 'sValue'), 1), displayOrder: 3 },
        { content: answers.C, dimensionCode: 'C', value: parseNumber(getCell(row, 'cValue'), 1), displayOrder: 4 },
      ],
    })
  })

  const seen = new Set()
  for (const q of questions) {
    if (seen.has(q.displayOrder)) errors.push(`STT ${q.displayOrder} bị trùng trong file.`)
    seen.add(q.displayOrder)
  }

  return { questions, errors }
}

export default function DiscAdminPage() {
  const [tests, setTests] = useState([])
  const [selected, setSelected] = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [testModal, setTestModal] = useState(null)
  const [questionModal, setQuestionModal] = useState(null)
  const [importModal, setImportModal] = useState(null)
  const [replaceExisting, setReplaceExisting] = useState(false)
  const [testForm, setTestForm] = useState(emptyTest)
  const [qForm, setQForm] = useState(emptyQuestion())
  const [confirm, setConfirm] = useState(null)
  const fileInputRef = useRef(null)

  const loadTests = async () => {
    setLoading(true)
    setError('')
    try {
      const rows = await getDiscTests()
      setTests(rows || [])
      const pick = selected ? rows.find((x) => x.id === selected.id) : rows?.[0]
      setSelected(pick || null)
      if (pick) await loadQuestions(pick.id)
      else setQuestions([])
    } catch (e) {
      setError(apiError(e))
    } finally {
      setLoading(false)
    }
  }

  const loadQuestions = async (id) => {
    try {
      setQuestions((await getDiscQuestions(id)) || [])
    } catch (e) {
      setError(apiError(e))
    }
  }

  useEffect(() => {
    loadTests()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const stats = useMemo(
    () => ({
      published: tests.filter((x) => x.status === 'PUBLISHED').length,
      totalQuestions: tests.reduce((sum, x) => sum + Number(x.questionCount || 0), 0),
      attempts: tests.reduce((sum, x) => sum + Number(x.attemptCount || 0), 0),
    }),
    [tests],
  )

  const selectTest = async (test) => {
    setSelected(test)
    setSuccess('')
    await loadQuestions(test.id)
  }

  const openNewTest = () => {
    setTestForm(emptyTest)
    setTestModal({ type: 'create' })
  }

  const openEditTest = (test) => {
    setTestForm({ ...emptyTest, ...test })
    setTestModal({ type: 'edit', row: test })
  }

  const saveTest = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const payload = {
        ...testForm,
        version: Number(testForm.version),
        durationMinutes: testForm.durationMinutes ? Number(testForm.durationMinutes) : null,
      }
      if (testModal.type === 'create') await createDiscTest(payload)
      else await updateDiscTest(testModal.row.id, payload)
      setTestModal(null)
      await loadTests()
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  const publish = async (test) => {
    setBusy(true)
    setError('')
    try {
      await updateDiscTest(test.id, {
        ...test,
        status: test.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
      })
      await loadTests()
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  const openNewQuestion = () => {
    if (!selected) return
    setQForm({ ...emptyQuestion(), displayOrder: questions.length + 1 })
    setQuestionModal({ type: 'create' })
  }

  const openEditQuestion = (question) => {
    setQForm({
      ...question,
      choices: (question.choices?.length ? question.choices : baseChoices()).map((x) => ({ ...x })),
    })
    setQuestionModal({ type: 'edit', row: question })
  }

  const saveQuestion = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const payload = {
        ...qForm,
        displayOrder: Number(qForm.displayOrder),
        choices: qForm.choices.map((choice, index) => ({
          ...choice,
          value: Number(choice.value || 1),
          displayOrder: index + 1,
        })),
      }
      if (questionModal.type === 'create') await createDiscQuestion(selected.id, payload)
      else await updateDiscQuestion(questionModal.row.id, payload)
      setQuestionModal(null)
      await loadQuestions(selected.id)
      await loadTests()
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      if (confirm.kind === 'test') {
        await deleteDiscTest(confirm.row.id)
        setConfirm(null)
        await loadTests()
      } else {
        await deleteDiscQuestion(confirm.row.id)
        setConfirm(null)
        await loadQuestions(selected.id)
        await loadTests()
      }
    } catch (err) {
      setError(apiError(err))
      setConfirm(null)
    } finally {
      setBusy(false)
    }
  }

  const setChoice = (index, key, value) =>
    setQForm({
      ...qForm,
      choices: qForm.choices.map((choice, i) => (i === index ? { ...choice, [key]: value } : choice)),
    })

  const chooseImportFile = () => {
    if (!selected) {
      setError('Hãy chọn một bài DISC trước khi import câu hỏi.')
      return
    }
    setError('')
    setSuccess('')
    fileInputRef.current?.click()
  }

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setBusy(true)
    setError('')
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
      const firstSheetName = workbook.SheetNames[0]
      const sheet = workbook.Sheets[firstSheetName]
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' })
      const parsed = parseImportRows(rows)

      if (!parsed.questions.length) {
        setError('File không có câu hỏi hợp lệ. Hãy dùng file mẫu HUBT.')
        return
      }

      setReplaceExisting(false)
      setImportModal({
        fileName: file.name,
        questions: parsed.questions,
        errors: parsed.errors,
      })
    } catch (err) {
      setError(`Không đọc được file: ${err?.message || 'định dạng không hợp lệ'}`)
    } finally {
      setBusy(false)
    }
  }

  const submitImport = async () => {
    if (!selected || !importModal) return
    if (importModal.errors.length) {
      setError('Hãy sửa các dòng lỗi trong file trước khi import.')
      return
    }

    setBusy(true)
    setError('')
    try {
      const result = await importDiscQuestions(selected.id, {
        replaceExisting,
        questions: importModal.questions,
      })
      setImportModal(null)
      setSuccess(
        `Đã import ${result?.importedQuestions ?? importModal.questions.length} câu hỏi và ${result?.importedChoices ?? importModal.questions.length * 4} lựa chọn vào bài DISC.`,
      )
      await loadQuestions(selected.id)
      await loadTests()
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="module-page">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        hidden
        onChange={handleImportFile}
      />

      <AdminPageHeader
        title="Quản trị DISC"
        description="Tạo bài đánh giá, nhập nhanh câu hỏi từ Excel/CSV và quản lý đáp án D/I/S/C. Câu hỏi thí sinh làm được lấy trực tiếp từ tests, test_questions và test_choices."
        actions={
          <button className="crud-btn primary" onClick={openNewTest}>
            <Plus size={16} /> Tạo bài DISC
          </button>
        }
      />

      <div className="module-stat-grid">
        <AdminStatCard icon={BrainCircuit} label="Bài DISC" value={tests.length} note="tests" />
        <AdminStatCard icon={Send} label="Đã publish" value={stats.published} tone="yellow" />
        <AdminStatCard icon={ListChecks} label="Tổng câu hỏi" value={stats.totalQuestions} />
        <AdminStatCard icon={BrainCircuit} label="Lượt làm" value={stats.attempts} note="test_attempts" tone="yellow" />
      </div>

      {error ? <div className="module-error">{error}</div> : null}
      {success ? <div className="module-success">{success}</div> : null}

      <div className="disc-admin-grid">
        <section className="module-table-card disc-test-list">
          <div className="disc-section-head">
            <div>
              <strong>Bài đánh giá DISC</strong>
              <span>Chọn một bài để quản lý câu hỏi</span>
            </div>
          </div>

          {loading ? (
            <div className="module-table-loading">Đang tải...</div>
          ) : (
            <div className="disc-test-items">
              {tests.map((test) => (
                <button
                  key={test.id}
                  className={`disc-test-item ${selected?.id === test.id ? 'active' : ''}`}
                  onClick={() => selectTest(test)}
                >
                  <div>
                    <strong>{test.name}</strong>
                    <span>{test.code} · v{test.version}</span>
                  </div>
                  <StatusPill value={test.status} />
                  <small>{test.questionCount || 0} câu · {test.attemptCount || 0} lượt</small>
                </button>
              ))}
              {!tests.length ? (
                <div className="module-empty static">
                  <strong>Chưa có bài DISC</strong>
                  <span>Tạo bài DISC đầu tiên để bắt đầu thêm câu hỏi.</span>
                </div>
              ) : null}
            </div>
          )}
        </section>

        <section className="module-table-card disc-question-panel">
          <div className="disc-section-head disc-question-toolbar">
            <div>
              <strong>{selected?.name || 'Câu hỏi DISC'}</strong>
              <span>{selected ? `${questions.length} câu hỏi` : 'Chưa chọn bài test'}</span>
            </div>

            {selected ? (
              <div className="disc-toolbar-actions">
                <button className="crud-btn soft" type="button" onClick={chooseImportFile} title="Import Excel / CSV">
                  <Upload size={14} /> Import Excel
                </button>
                <button className="crud-btn soft" type="button" onClick={()=>{
                  const book=XLSX.utils.book_new()
                  const sheet=XLSX.utils.json_to_sheet(DISC_TEMPLATE_ROWS)
                  XLSX.utils.book_append_sheet(book,sheet,'DISC 28 cau')
                  XLSX.writeFile(book,'DISC_HUBT_28_cau.xlsx')
                }}><Download size={14}/> Tải file mẫu</button>
                <button title="Sửa bài" onClick={() => openEditTest(selected)}>
                  <Edit3 size={15} />
                </button>
                <button title={selected.status === 'PUBLISHED' ? 'Đưa về draft' : 'Publish'} onClick={() => publish(selected)}>
                  <Send size={15} />
                </button>
                <button className="danger" title="Xóa/Archive" onClick={() => setConfirm({ kind: 'test', row: selected })}>
                  <Trash2 size={15} />
                </button>
                <button className="crud-btn primary disc-add-question" onClick={openNewQuestion}>
                  <Plus size={14} /> Thêm câu hỏi
                </button>
              </div>
            ) : null}
          </div>

          <div className="disc-import-hint">
            <FileSpreadsheet size={18} />
            <div>
              <strong>Nhập 28 câu một lần bằng Excel</strong>
              <span>Mỗi dòng là 1 câu hỏi, gồm 4 đáp án D/I/S/C. Có thể dùng file mẫu rồi sửa nội dung trước khi import.</span>
            </div>
          </div>

          <div className="disc-question-list">
            {questions.map((question) => (
              <div className="disc-question-card" key={question.id}>
                <div className="disc-question-index">{question.displayOrder}</div>
                <div className="disc-question-copy">
                  <strong>{question.content}</strong>
                  <div className="disc-choice-preview">
                    {(question.choices || []).map((choice) => (
                      <span key={choice.id || choice.dimensionCode}>
                        <b>{choice.dimensionCode}</b>{choice.content}
                      </span>
                    ))}
                  </div>
                </div>
                <StatusPill value={question.status} />
                <div className="crud-actions">
                  <button onClick={() => openEditQuestion(question)}><Edit3 size={15} /></button>
                  <button className="danger" onClick={() => setConfirm({ kind: 'question', row: question })}><Trash2 size={15} /></button>
                </div>
              </div>
            ))}

            {selected && !questions.length ? (
              <div className="module-empty static">
                <strong>Chưa có câu hỏi</strong>
                <span>Nhấn “Import Excel” để nhập hàng loạt hoặc “Thêm câu hỏi” để nhập thủ công.</span>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <AdminModal
        open={!!testModal}
        title={testModal?.type === 'create' ? 'Tạo bài DISC' : 'Cập nhật bài DISC'}
        onClose={() => setTestModal(null)}
        onSubmit={saveTest}
        loading={busy}
      >
        <div className="crud-form-grid">
          <Field label="Mã bài *"><input required value={testForm.code} onChange={(e) => setTestForm({ ...testForm, code: e.target.value })} /></Field>
          <Field label="Tên bài *"><input required value={testForm.name} onChange={(e) => setTestForm({ ...testForm, name: e.target.value })} /></Field>
          <Field label="Version"><input type="number" min="1" value={testForm.version} onChange={(e) => setTestForm({ ...testForm, version: e.target.value })} /></Field>
          <Field label="Thời lượng (phút)"><input type="number" min="1" value={testForm.durationMinutes || ''} onChange={(e) => setTestForm({ ...testForm, durationMinutes: e.target.value })} /></Field>
          <Field label="Trạng thái"><select value={testForm.status} onChange={(e) => setTestForm({ ...testForm, status: e.target.value })}><option>DRAFT</option><option>PUBLISHED</option><option>ARCHIVED</option></select></Field>
          <Field label="Scoring method"><input value={testForm.scoringMethod || ''} onChange={(e) => setTestForm({ ...testForm, scoringMethod: e.target.value })} /></Field>
          <Field label="Mô tả" wide><textarea rows="3" value={testForm.description || ''} onChange={(e) => setTestForm({ ...testForm, description: e.target.value })} /></Field>
        </div>
      </AdminModal>

      <AdminModal
        open={!!questionModal}
        wide
        title={questionModal?.type === 'create' ? 'Thêm câu hỏi DISC' : 'Sửa câu hỏi DISC'}
        subtitle="Mỗi lựa chọn được gắn một dimension D/I/S/C; mặc định mỗi lựa chọn cộng 1 điểm cho dimension tương ứng."
        onClose={() => setQuestionModal(null)}
        onSubmit={saveQuestion}
        loading={busy}
      >
        <div className="crud-form-grid three">
          <Field label="Thứ tự *"><input type="number" min="1" required value={qForm.displayOrder} onChange={(e) => setQForm({ ...qForm, displayOrder: e.target.value })} /></Field>
          <Field label="Loại câu"><select value={qForm.questionType} onChange={(e) => setQForm({ ...qForm, questionType: e.target.value })}><option>SINGLE_CHOICE</option><option>MULTIPLE_CHOICE</option><option>SCALE</option></select></Field>
          <Field label="Trạng thái"><select value={qForm.status} onChange={(e) => setQForm({ ...qForm, status: e.target.value })}><option>ACTIVE</option><option>INACTIVE</option></select></Field>
          <Field label="Nội dung câu hỏi *" wide><textarea required rows="3" value={qForm.content} onChange={(e) => setQForm({ ...qForm, content: e.target.value })} /></Field>
        </div>
        <div className="disc-choice-editor">
          {qForm.choices.map((choice, index) => (
            <div key={choice.dimensionCode} className="disc-choice-edit-row">
              <b>{choice.dimensionCode}</b>
              <input required placeholder={`Nội dung lựa chọn ${choice.dimensionCode}`} value={choice.content || ''} onChange={(e) => setChoice(index, 'content', e.target.value)} />
              <input type="number" step="0.1" min="0" value={choice.value ?? 1} onChange={(e) => setChoice(index, 'value', e.target.value)} />
            </div>
          ))}
        </div>
      </AdminModal>

      <AdminModal
        open={!!importModal}
        wide
        title="Import câu hỏi DISC từ Excel / CSV"
        subtitle={importModal ? `${importModal.fileName} · ${importModal.questions.length} câu hỏi nhận diện được` : ''}
        onClose={() => setImportModal(null)}
        onSubmit={(e) => { e.preventDefault(); submitImport() }}
        submitLabel="Import câu hỏi"
        loading={busy}
      >
        {importModal ? (
          <div className="disc-import-modal">
            <div className={`disc-import-summary ${importModal.errors.length ? 'has-error' : ''}`}>
              <div><strong>{importModal.questions.length}</strong><span>Câu hỏi</span></div>
              <div><strong>{importModal.questions.length * 4}</strong><span>Lựa chọn D/I/S/C</span></div>
              <div><strong>{importModal.errors.length}</strong><span>Dòng lỗi</span></div>
            </div>

            {importModal.errors.length ? (
              <div className="disc-import-errors">
                <strong>Cần sửa file trước khi import:</strong>
                {importModal.errors.slice(0, 8).map((item) => <span key={item}>{item}</span>)}
                {importModal.errors.length > 8 ? <span>... và {importModal.errors.length - 8} lỗi khác</span> : null}
              </div>
            ) : (
              <div className="disc-import-ok">File hợp lệ. Backend sẽ tạo toàn bộ câu hỏi và 4 đáp án cho từng câu trong một lần.</div>
            )}

            <label className="disc-import-replace">
              <input type="checkbox" checked={replaceExisting} onChange={(e) => setReplaceExisting(e.target.checked)} />
              <span>
                <strong>Thay thế toàn bộ câu hỏi hiện tại</strong>
                <small>Nếu bỏ chọn, câu hỏi trong file sẽ được nối thêm. Bài đã có câu trả lời sẽ không được phép ghi đè.</small>
              </span>
            </label>

            <div className="disc-import-preview">
              <div className="disc-import-preview-head">Xem trước 5 câu đầu</div>
              {importModal.questions.slice(0, 5).map((question) => (
                <div className="disc-import-preview-row" key={`${question.displayOrder}-${question.content}`}>
                  <b>{question.displayOrder}</b>
                  <span>{question.content}</span>
                  <em>D / I / S / C</em>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </AdminModal>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === 'test' ? 'Xóa bài DISC?' : 'Xóa câu hỏi?'}
        message={confirm?.kind === 'test'
          ? 'Nếu bài đã có lượt làm, backend sẽ ARCHIVE thay vì xóa để giữ lịch sử.'
          : 'Câu hỏi đã có câu trả lời sẽ không được phép sửa/xóa; hãy tạo version mới.'}
        confirmLabel={confirm?.kind === 'test' ? 'Xóa / Archive' : 'Xóa câu hỏi'}
        onConfirm={remove}
        onClose={() => setConfirm(null)}
        loading={busy}
      />
    </div>
  )
}

function Field({ label, children, wide = false }) {
  return <label className={`crud-field ${wide ? 'wide' : ''}`}><span>{label}</span>{children}</label>
}
