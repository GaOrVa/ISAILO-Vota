// ===============================
// Variables globales
// ===============================
let allCandidates = [];
let filteredCandidates = [];

// URLs de la API
const API_BASE_URL = '/api/candidatos';

// ===============================
// Funciones de utilidad
// ===============================
function showLoading(show = true) {
  document.getElementById('loading').style.display = show ? 'block' : 'none';
}

function showAlert(message, type = 'success') {
  const container = document.getElementById('alert-container');
  const alert = document.createElement('div');
  alert.className = `alert alert-${type}`;
  alert.textContent = message;
  
  container.appendChild(alert);
  
  setTimeout(() => {
    alert.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => {
      if (container.contains(alert)) container.removeChild(alert);
    }, 300);
  }, 4000);
}

// ===============================
// Funciones de navegación
// ===============================
function showMainMenu() {
  document.getElementById('main-title').textContent = ' Gestión de Candidatos';
  document.getElementById('main-menu').style.display = 'flex';
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('candidates-list').style.display = 'none';
  document.getElementById('edit-form').style.display = 'none';
}

function showRegisterForm() {
  document.getElementById('main-title').textContent = ' Registrar Candidato';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').style.display = 'block';
  document.getElementById('candidates-list').style.display = 'none';
  document.getElementById('edit-form').style.display = 'none';
  
  document.getElementById('register-form').querySelector('form').reset();
}

async function showCandidatesList() {
  document.getElementById('main-title').textContent = ' Lista de Candidatos';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('candidates-list').style.display = 'block';
  document.getElementById('edit-form').style.display = 'none';
  
  document.getElementById('search-box').value = '';
  await loadCandidates();
}

function showEditForm(candidateId) {
  const candidate = allCandidates.find(c => c.id == candidateId);
  if (!candidate) {
    showAlert('Candidato no encontrado', 'error');
    return;
  }
  
  document.getElementById('main-title').textContent = ' Editar Candidato';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('candidates-list').style.display = 'none';
  document.getElementById('edit-form').style.display = 'block';
  
  document.getElementById('edit-id').value = candidate.id;
  document.getElementById('edit-estudiante_id').value = candidate.estudiante_id || '';
  document.getElementById('edit-nombre').value = candidate.nombre;
  document.getElementById('edit-cargo').value = candidate.cargo;
  document.getElementById('edit-slogan').value = candidate.slogan;
  document.getElementById('edit-propuestas').value = candidate.propuestas || '';
  document.getElementById('edit-foto_url').value = candidate.foto_url || '';
}

// ===============================
// Funciones de API
// ===============================
async function loadCandidates() {
  showLoading(true);
  try {
    const response = await fetch(API_BASE_URL);
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
    
    const data = await response.json();
    if (data.success) {
      allCandidates = data.data || [];
      filteredCandidates = [...allCandidates];
      displayCandidates();
    } else {
      showAlert(data.message || 'Error al cargar candidatos', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error al conectar con el servidor: ' + error.message, 'error');
  } finally {
    showLoading(false);
  }
}

// ===============================
// Registrar candidato (máx 10 por cargo)
// ===============================
async function registerCandidate(event) {
  event.preventDefault();
  
  const submitButton = event.target.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;
  
  submitButton.disabled = true;
  submitButton.textContent = 'Registrando...';
  showLoading(true);
  
  const formData = new FormData(event.target);
  const candidateData = {
    estudiante_id: formData.get('estudiante_id'),
    nombre: formData.get('nombre'),
    cargo: formData.get('cargo'),
    slogan: formData.get('slogan'),
    propuestas: formData.get('propuestas'),
    foto_url: formData.get('foto_url'),
    estado: 'activo'
  };

  // Validar máximo 10 candidatos por cargo
  const currentCount = allCandidates.filter(c => c.cargo === candidateData.cargo).length;
  if (currentCount >= 10) {
    showAlert(`Ya existen 10 candidatos registrados para el cargo de ${candidateData.cargo}.`, 'error');
    showLoading(false);
    submitButton.disabled = false;
    submitButton.textContent = originalText;
    return;
  }

  try {
    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(candidateData)
    });
    
    const data = await response.json();
    if (data.success) {
      showAlert(data.message || 'Candidato registrado exitosamente', 'success');
      event.target.reset();
      await loadCandidates();
    } else {
      showAlert(data.message || 'Error al registrar el candidato', 'error');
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

// ===============================
// Actualizar candidato
// ===============================
async function updateCandidate(event) {
  event.preventDefault();
  
  const submitButton = event.target.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;
  
  submitButton.disabled = true;
  submitButton.textContent = 'Actualizando...';
  showLoading(true);
  
  const formData = new FormData(event.target);
  const candidateId = document.getElementById('edit-id').value;
  const candidateData = {
    estudiante_id: formData.get('estudiante_id'),
    nombre: formData.get('nombre'),
    cargo: formData.get('cargo'),
    slogan: formData.get('slogan'),
    propuestas: formData.get('propuestas'),
    foto_url: formData.get('foto_url'),
    estado: 'activo'
  };
  
  try {
    const response = await fetch(`${API_BASE_URL}/${candidateId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(candidateData)
    });
    
    const data = await response.json();
    if (data.success) {
      showAlert(data.message || 'Candidato actualizado exitosamente', 'success');
      await showCandidatesList();
    } else {
      showAlert(data.message || 'Error al actualizar el candidato', 'error');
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

// ===============================
// Eliminar candidato
// ===============================
async function deleteCandidate(candidateId) {
  const candidate = allCandidates.find(c => c.id == candidateId);
  if (!candidate) {
    showAlert('Candidato no encontrado', 'error');
    return;
  }
  
  const confirmMessage = `¿Estás seguro de que quieres eliminar a ${candidate.nombre}?\n\nEsta acción no se puede deshacer.`;
  if (!confirm(confirmMessage)) return;
  
  showLoading(true);
  try {
    const response = await fetch(`${API_BASE_URL}/${candidateId}`, { method: 'DELETE' });
    const data = await response.json();
    
    if (data.success) {
      showAlert(data.message || 'Candidato eliminado exitosamente', 'success');
      await loadCandidates();
    } else {
      showAlert(data.message || 'Error al eliminar el candidato', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error al conectar con el servidor: ' + error.message, 'error');
  } finally {
    showLoading(false);
  }
}

// ===============================
// Buscar candidatos
// ===============================
function searchCandidates() {
  const searchTerm = document.getElementById('search-box').value.toLowerCase().trim();
  filteredCandidates = searchTerm === ''
    ? [...allCandidates]
    : allCandidates.filter(c =>
        c.nombre.toLowerCase().includes(searchTerm) ||
        c.cargo.toLowerCase().includes(searchTerm) ||
        c.slogan.toLowerCase().includes(searchTerm) ||
        (c.propuestas && c.propuestas.toLowerCase().includes(searchTerm))
      );
  displayCandidates();
}

// ===============================
// Mostrar candidatos
// ===============================
function displayCandidates() {
  const container = document.getElementById('candidates-container');
  const counter = document.getElementById('results-counter');
  
  if (allCandidates.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:40px;color:#666;">No hay candidatos registrados</div>';
    counter.textContent = '';
    return;
  }

  if (filteredCandidates.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:40px;color:#666;">No se encontraron candidatos</div>';
    counter.textContent = '0 candidatos encontrados';
    return;
  }

  counter.textContent = `${filteredCandidates.length} de ${allCandidates.length} candidatos encontrados`;

  const cargoNames = {
    personero: 'Personero Estudiantil',
    contralor: 'Contralor Estudiantil',
    cabildante: 'Cabildante Estudiantil'
  };

  container.innerHTML = filteredCandidates.map(c => `
    <div class="candidate-card" style="margin-bottom:20px;">
      ${c.foto_url ? `<img src="${escapeHtml(c.foto_url)}" alt="Foto de ${escapeHtml(c.nombre)}" class="candidate-img">`
                    : `<div class="candidate-photo">${escapeHtml(c.nombre.charAt(0))}</div>`}
      <div class="candidate-name">${escapeHtml(c.nombre)} <small>(ID estudiante: ${escapeHtml(c.estudiante_id || '-')})</small></div>
      <div style="color:#A31414;font-weight:bold;margin:8px 0;">${cargoNames[c.cargo] || c.cargo}</div>
      <div class="candidate-slogan">"${escapeHtml(c.slogan)}"</div>
      ${c.propuestas ? `<div class="candidate-propuestas"><h5>📋 Propuestas:</h5><p>${escapeHtml(c.propuestas)}</p></div>` : ''}
      <div style="display:flex;gap:10px;margin-top:15px;justify-content:center;">
        <button class="edit-btn" onclick="showEditForm(${c.id})"> Editar</button>
        <button class="delete-btn" onclick="deleteCandidate(${c.id})"> Eliminar</button>
      </div>
    </div>
  `).join('');
}

// ===============================
// Evitar inyección HTML
// ===============================
function escapeHtml(text) {
  if (!text) return '';
  return text.toString().replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  }[m]));
}

// ===============================
// Eventos globales
// ===============================
window.addEventListener('online', () => showAlert('Conexión restablecida', 'success'));
window.addEventListener('offline', () => showAlert('Sin conexión a internet', 'error'));

// ===============================
// Inicialización
// ===============================
document.addEventListener('DOMContentLoaded', () => {
  console.log('Sistema de Gestión de Candidatos iniciado correctamente');
  showMainMenu();
});
