const DB_URL = 'https://lab20-ea8d6-default-rtdb.firebaseio.com'
const TODOS_URL = `${DB_URL}/todos.json`

const list = document.getElementById('todo-list')
const itemCountSpan = document.getElementById('item-count')
const uncheckedCountSpan = document.getElementById('unchecked-count')
const statusContainer = document.getElementById('status-container')
const newTodoBtn = document.getElementById('new-todo-btn')

let todos = []
let isLoading = false
let errorMessage = null

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Завдання 6: Умовний рендеринг статусу завантаження та помилок
function renderStatus() {
  if (newTodoBtn) {
    newTodoBtn.disabled = isLoading
  }

  let html = ''

  if (isLoading) {
    html += `
      <div class="alert alert-info d-flex align-items-center mb-2" role="status">
        <div class="spinner-border spinner-border-sm me-2" aria-hidden="true"></div>
        <span>Завантаження даних з бази...</span>
      </div>
    `
  }

  if (errorMessage) {
    html += `
      <div class="alert alert-danger alert-dismissible fade show mb-2" role="alert">
        <strong>Помилка:</strong> ${escapeHtml(errorMessage)}
        <button type="button" class="btn-close" aria-label="Close" onclick="clearError()"></button>
      </div>
    `
  }

  statusContainer.innerHTML = html
}

function setLoading(state) {
  isLoading = state
  renderStatus()
}

function setError(message) {
  errorMessage = message
  renderStatus()
}

function clearError() {
  setError(null)
}

// Завдання 3: Читання даних з БД (GET)
async function fetchTodos() {
  setLoading(true)
  setError(null)

  try {
    const response = await fetch(TODOS_URL)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: не вдалося отримати дані`)
    }

    const data = await response.json()
    todos = data
      ? Object.keys(data).map(key => ({
          id: key,
          text: data[key].text,
          checked: Boolean(data[key].checked)
        }))
      : []

    render(todos)
    updateCounter()
  } catch (err) {
    console.error('Помилка читання з БД:', err)
    setError(err.message || 'Не вдалося завантажити список справ')
  } finally {
    setLoading(false)
  }
}

// Завдання 2: Додавання даних у БД (POST)
async function addTodo(todoData) {
  setLoading(true)
  setError(null)

  try {
    const response = await fetch(TODOS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8'
      },
      body: JSON.stringify(todoData)
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: не вдалося додати запис`)
    }

    // Firebase повертає об'єкт виду { "name": "-Nx..." }
    const data = await response.json()
    console.log('Відповідь Firebase (POST):', data)

    const createdTodo = {
      id: data.name,
      text: todoData.text,
      checked: todoData.checked
    }

    todos.push(createdTodo)
    render(todos)
    updateCounter()
  } catch (err) {
    console.error('Помилка додавання в БД:', err)
    setError(err.message || 'Не вдалося додати справу')
  } finally {
    setLoading(false)
  }
}

async function newTodo() {
  const text = prompt('Введіть нове завдання:')
  if (!text || !text.trim()) {
    return
  }

  // Передаємо у БД об'єкт без id (Firebase згенерує ключ автоматично)
  await addTodo({
    text: text.trim(),
    checked: false
  })
}

function renderTodo(todo) {
  const checkedAttr = todo.checked ? 'checked' : ''
  const textClass = todo.checked ? 'text-success text-decoration-line-through' : ''
  const safeId = escapeHtml(todo.id)

  return `
    <li class="list-group-item">
      <input
        type="checkbox"
        class="form-check-input me-2"
        id="${safeId}"
        ${checkedAttr}
        onchange="checkTodo('${safeId}')"
      />
      <label for="${safeId}">
        <span class="${textClass}">${escapeHtml(todo.text)}</span>
      </label>
      <button
        class="btn btn-danger btn-sm float-end"
        onclick="deleteTodo('${safeId}')"
      >delete</button>
    </li>
  `
}

function render(todosArray) {
  list.innerHTML = todosArray.map(renderTodo).join('')
}

function updateCounter() {
  itemCountSpan.textContent = todos.length
  const uncheckedCount = todos.filter(todo => !todo.checked).length
  uncheckedCountSpan.textContent = uncheckedCount
}

// Завдання 4: Видалення даних з БД (DELETE)
async function deleteTodo(id) {
  setLoading(true)
  setError(null)

  try {
    const response = await fetch(`${DB_URL}/todos/${encodeURIComponent(id)}.json`, {
      method: 'DELETE'
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: не вдалося видалити запис`)
    }

    todos = todos.filter(todo => todo.id !== id)
    render(todos)
    updateCounter()
  } catch (err) {
    console.error('Помилка видалення з БД:', err)
    setError(err.message || 'Не вдалося видалити справу')
  } finally {
    setLoading(false)
  }
}

// Завдання 5: Оновлення даних в БД (PATCH)
async function checkTodo(id) {
  const targetTodo = todos.find(todo => todo.id === id)
  if (!targetTodo) {
    return
  }

  const nextChecked = !targetTodo.checked
  setLoading(true)
  setError(null)

  try {
    const response = await fetch(`${DB_URL}/todos/${encodeURIComponent(id)}.json`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8'
      },
      body: JSON.stringify({ checked: nextChecked })
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: не вдалося оновити запис`)
    }

    todos = todos.map(todo =>
      todo.id === id ? { ...todo, checked: nextChecked } : todo
    )
    render(todos)
    updateCounter()
  } catch (err) {
    console.error('Помилка оновлення в БД:', err)
    setError(err.message || 'Не вдалося оновити статус справи')
    render(todos)
  } finally {
    setLoading(false)
  }
}

fetchTodos()