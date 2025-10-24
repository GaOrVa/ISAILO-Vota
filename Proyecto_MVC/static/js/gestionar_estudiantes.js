// Variables globales
let allStudents = [];
let filteredStudents = [];

// URLs de la API
const API_BASE_URL = '/api/estudiantes';

// Funciones de utilidad
function showLoading(show = true) {
  const loadingElement = document.getElementById('loading');
  if (loadingElement) {
    loadingElement.style.display = show ? 'block' : 'none';
  }
}

function showAlert(message, type = 'success') {
  const container = document.getElementById('alert-container');
  const alert = document.createElement('div');
  alert.className = `alert alert-${type}`;
  alert.textContent = message;
  
  container.appendChild(alert);
  
  // Remover alerta después de 3 segundos
  setTimeout(() => {
    if (container.contains(alert)) {
      container.removeChild(alert);
    }
  }, 3000);
}

// Funciones de navegación
function showMainMenu() {
  document.getElementById('main-title').textContent = 'Gestión de Estudiantes';
  document.getElementById('main-menu').style.display = 'flex';
  document.getElementById('register-form').classList.remove('active');
  document.getElementById('students-list').classList.remove('active');
  document.getElementById('edit-form').classList.remove('active');
  
  // Limpiar formulario de registro
  const registerForm = document.getElementById('register-form').querySelector('form');
  if (registerForm) {
    registerForm.reset();
  }
  
  // Limpiar mensajes de alerta
  document.getElementById('alert-container').innerHTML = '';
}

function showRegisterForm() {
  document.getElementById('main-title').textContent = 'Registrar Estudiante';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').classList.add('active');
  document.getElementById('students-list').classList.remove('active');
  document.getElementById('edit-form').classList.remove('active');
  
  // Limpiar formulario
  document.getElementById('register-form').querySelector('form').reset();
  
  // Limpiar mensajes de alerta
  document.getElementById('alert-container').innerHTML = '';
}

async function showStudentsList() {
  document.getElementById('main-title').textContent = 'Lista de Estudiantes';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').classList.remove('active');
  document.getElementById('students-list').classList.add('active');
  document.getElementById('edit-form').classList.remove('active');
  
  // Limpiar búsqueda y cargar estudiantes
  document.getElementById('search-box').value = '';
  document.getElementById('alert-container').innerHTML = '';
  await loadStudents();
}

function showEditForm(studentId) {
  const student = allStudents.find(s => s.id == studentId);
  
  if (!student) {
    showAlert('Estudiante no encontrado', 'error');
    return;
  }
  
  document.getElementById('main-title').textContent = 'Editar Estudiante';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').classList.remove('active');
  document.getElementById('students-list').classList.remove('active');
  document.getElementById('edit-form').classList.add('active');
  
  // Llenar el formulario con los datos del estudiante
  document.getElementById('edit-id').value = student.id;
  document.getElementById('edit-nombre').value = student.nombre;
  document.getElementById('edit-apellido').value = student.apellido;
  document.getElementById('edit-grado').value = student.grado;
  document.getElementById('edit-correo').value = student.correo;
  
  // Limpiar mensajes de alerta
  document.getElementById('alert-container').innerHTML = '';
}

// Funciones de API
async function loadStudents() {
  showLoading(true);
  try {
    const response = await fetch(API_BASE_URL, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.success) {
      allStudents = data.data || [];
      filteredStudents = [...allStudents];
      displayStudents();
    } else {
      showAlert(data.message || 'Error al cargar estudiantes', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error al conectar con el servidor: ' + error.message, 'error');
  } finally {
    showLoading(false);
  }
}

async function registerStudent(event) {
  event.preventDefault();
  
  const submitButton = event.target.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;
  
  submitButton.disabled = true;
  submitButton.textContent = 'Registrando...';
  showLoading(true);
  
  const formData = new FormData(event.target);
  const studentData = {
    nombre: formData.get('nombre'),
    apellido: formData.get('apellido'),
    grado: formData.get('grado'),
    correo: formData.get('correo')
  };
  
  try {
    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(studentData)
    });
    
    const data = await response.json();
    
    if (data.success) {
      showAlert(data.message || 'Estudiante registrado exitosamente');
      event.target.reset();
    } else {
      showAlert(data.message || 'Error al registrar el estudiante', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error al conectar con el servidor: ' + error.message, 'error');
  } finally {
    showLoading(false);
    submitButton.disabled = false;
    submitButton.textContent = originalText;
  }
}

async function updateStudent(event) {
  event.preventDefault();
  
  const submitButton = event.target.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;
  
  submitButton.disabled = true;
  submitButton.textContent = 'Actualizando...';
  showLoading(true);
  
  const formData = new FormData(event.target);
  const studentId = document.getElementById('edit-id').value;
  const studentData = {
    nombre: formData.get('nombre'),
    apellido: formData.get('apellido'),
    grado: formData.get('grado'),
    correo: formData.get('correo')
  };
  
  try {
    const response = await fetch(`${API_BASE_URL}/${studentId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(studentData)
    });
    
    const data = await response.json();
    
    if (data.success) {
      showAlert(data.message || 'Estudiante actualizado exitosamente');
      await showStudentsList();
    } else {
      showAlert(data.message || 'Error al actualizar el estudiante', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error al conectar con el servidor: ' + error.message, 'error');
  } finally {
    showLoading(false);
    submitButton.disabled = false;
    submitButton.textContent = originalText;
  }
}

async function deleteStudent(studentId) {
  const student = allStudents.find(s => s.id == studentId);
  
  if (!student) {
    showAlert('Estudiante no encontrado', 'error');
    return;
  }
  
  const confirmMessage = `¿Estás seguro de que quieres eliminar a ${student.nombre} ${student.apellido}?\n\nEsta acción no se puede deshacer.`;
  
  if (confirm(confirmMessage)) {
    showLoading(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/${studentId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        showAlert(data.message || 'Estudiante eliminado exitosamente');
        await loadStudents();
      } else {
        showAlert(data.message || 'Error al eliminar el estudiante', 'error');
      }
    } catch (error) {
      console.error('Error:', error);
      showAlert('Error al conectar con el servidor: ' + error.message, 'error');
    } finally {
      showLoading(false);
    }
  }
}

// Función de búsqueda
function searchStudents() {
  const searchTerm = document.getElementById('search-box').value.toLowerCase().trim();
  
  if (searchTerm === '') {
    filteredStudents = [...allStudents];
  } else {
    filteredStudents = allStudents.filter(student =>
      student.nombre.toLowerCase().includes(searchTerm) ||
      student.apellido.toLowerCase().includes(searchTerm) ||
      student.grado.toLowerCase().includes(searchTerm) ||
      student.correo.toLowerCase().includes(searchTerm)
    );
  }
  
  displayStudents();
}

// Función para mostrar la lista de estudiantes en tabla
function displayStudents() {
  const container = document.getElementById('students-container');
  const counter = document.getElementById('results-counter');
  
  if (allStudents.length === 0) {
    container.innerHTML = '<div class="no-students">No hay estudiantes registrados</div>';
    counter.textContent = '';
    return;
  }
  
  if (filteredStudents.length === 0) {
    container.innerHTML = '<div class="no-students">No se encontraron estudiantes que coincidan con la búsqueda</div>';
    counter.textContent = '0 estudiantes encontrados';
    return;
  }
  
  // Mostrar contador de resultados
  const searchTerm = document.getElementById('search-box').value.trim();
  if (searchTerm) {
    counter.textContent = `${filteredStudents.length} de ${allStudents.length} estudiantes encontrados`;
  } else {
    counter.textContent = `${allStudents.length} estudiantes registrados`;
  }
  
  // Generar tabla
  const tableHTML = `
    <div class="table-container">
      <table class="students-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre Completo</th>
            <th>Grado</th>
            <th>Correo Electrónico</th>
            <th>Fecha de Registro</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          ${filteredStudents.map((student) => `
            <tr>
              <td>${student.id}</td>
              <td>${escapeHtml(student.nombre)} ${escapeHtml(student.apellido)}</td>
              <td>${escapeHtml(student.grado)}</td>
              <td>${escapeHtml(student.correo)}</td>
              <td>${formatDate(student.fecha_creacion)}</td>
              <td class="actions-cell">
                <button class="edit-btn" onclick="showEditForm(${student.id})" title="Editar estudiante">
                  ✏️ Editar
                </button>
                <button class="delete-btn" onclick="deleteStudent(${student.id})" title="Eliminar estudiante">
                  🗑️ Eliminar
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  
  container.innerHTML = tableHTML;
}

// Función para formatear fechas
function formatDate(dateString) {
  if (!dateString) return 'No disponible';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return dateString;
  }
}

// Función para escapar HTML y prevenir XSS
function escapeHtml(text) {
  if (!text) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.toString().replace(/[&<>"']/g, function(m) { return map[m]; });
}

// Event listeners
window.addEventListener('online', function() {
  showAlert('Conexión restablecida', 'success');
});

window.addEventListener('offline', function() {
  showAlert('Sin conexión a internet', 'error');
});

// Función de inicialización
document.addEventListener('DOMContentLoaded', function() {
  console.log('Sistema de Gestión de Estudiantes iniciado correctamente');
  // Asegurar que el menú principal esté visible al cargar
  showMainMenu();
});