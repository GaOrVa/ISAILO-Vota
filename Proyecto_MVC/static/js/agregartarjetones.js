// Variables globales
let allTarjetones = [];
let filteredTarjetones = [];
let allCandidatos = []; // Para seleccionar candidatos

// URLs de la API
const API_BASE_URL = '/api/tarjetones';
const API_CANDIDATOS_URL = '/api/candidatos';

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
  
  setTimeout(() => {
    if (container.contains(alert)) {
      container.removeChild(alert);
    }
  }, 3000);
}

// Funciones de navegación
function showMainMenu() {
  document.getElementById('main-title').textContent = 'Gestión de Tarjetones';
  document.getElementById('main-menu').style.display = 'flex';
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('tarjetones-list').style.display = 'none';
  document.getElementById('edit-form').style.display = 'none';
  
  document.getElementById('alert-container').innerHTML = '';
}

async function showRegisterForm() {
  document.getElementById('main-title').textContent = 'Agregar Tarjetón';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').style.display = 'block';
  document.getElementById('tarjetones-list').style.display = 'none';
  document.getElementById('edit-form').style.display = 'none';
  
  // Cargar candidatos para el select
  await loadCandidatosForSelect('candidato_id');
  
  document.getElementById('register-form').querySelector('form').reset();
  document.getElementById('alert-container').innerHTML = '';
}

async function showTarjetonesList() {
  document.getElementById('main-title').textContent = 'Lista de Tarjetones';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('tarjetones-list').style.display = 'block';
  document.getElementById('edit-form').style.display = 'none';
  
  document.getElementById('search-box').value = '';
  document.getElementById('alert-container').innerHTML = '';
  await loadTarjetones();
}

async function showEditForm(tarjetonId) {
  const tarjeton = allTarjetones.find(t => t.id == tarjetonId);
  
  if (!tarjeton) {
    showAlert('Tarjetón no encontrado', 'error');
    return;
  }
  
  document.getElementById('main-title').textContent = 'Editar Tarjetón';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('tarjetones-list').style.display = 'none';
  document.getElementById('edit-form').style.display = 'block';
  
  // Cargar candidatos para el select de edición
  await loadCandidatosForSelect('edit-candidato_id', tarjeton.candidato_id);
  
  document.getElementById('edit-id').value = tarjeton.id;
  document.getElementById('edit-numero_tarjeton').value = tarjeton.numero_tarjeton;
  document.getElementById('edit-cargo').value = tarjeton.cargo;
  
  document.getElementById('alert-container').innerHTML = '';
}

// Cargar candidatos para el select
async function loadCandidatosForSelect(selectId, selectedId = null) {
  showLoading(true);
  try {
    const response = await fetch(API_CANDIDATOS_URL);
    const data = await response.json();
    
    if (data.success) {
      allCandidatos = data.data || [];
      
      const select = document.getElementById(selectId);
      select.innerHTML = '<option value="">Selecciona un candidato</option>';
      
      // Agrupar por cargo
      const personeros = allCandidatos.filter(c => c.cargo === 'personero');
      const contralores = allCandidatos.filter(c => c.cargo === 'contralor');
      const cabildantes = allCandidatos.filter(c => c.cargo === 'cabildante');
      
      if (personeros.length > 0) {
        const optgroup1 = document.createElement('optgroup');
        optgroup1.label = ' Personeros';
        personeros.forEach(c => {
          const option = document.createElement('option');
          option.value = c.id;
          option.textContent = `${c.nombre} - ${c.slogan}`;
          if (selectedId && c.id == selectedId) option.selected = true;
          optgroup1.appendChild(option);
        });
        select.appendChild(optgroup1);
      }
      
      if (contralores.length > 0) {
        const optgroup2 = document.createElement('optgroup');
        optgroup2.label = ' Contralores';
        contralores.forEach(c => {
          const option = document.createElement('option');
          option.value = c.id;
          option.textContent = `${c.nombre} - ${c.slogan}`;
          if (selectedId && c.id == selectedId) option.selected = true;
          optgroup2.appendChild(option);
        });
        select.appendChild(optgroup2);
      }
      
      if (cabildantes.length > 0) {
        const optgroup3 = document.createElement('optgroup');
        optgroup3.label = ' Cabildantes';
        cabildantes.forEach(c => {
          const option = document.createElement('option');
          option.value = c.id;
          option.textContent = `${c.nombre} - ${c.slogan}`;
          if (selectedId && c.id == selectedId) option.selected = true;
          optgroup3.appendChild(option);
        });
        select.appendChild(optgroup3);
      }
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error al cargar candidatos', 'error');
  } finally {
    showLoading(false);
  }
}

// Funciones de API
async function loadTarjetones() {
  showLoading(true);
  try {
    const response = await fetch(API_BASE_URL);
    
    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.success) {
      allTarjetones = data.data || [];
      filteredTarjetones = [...allTarjetones];
      displayTarjetones();
    } else {
      showAlert(data.message || 'Error al cargar tarjetones', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error al conectar con el servidor: ' + error.message, 'error');
  } finally {
    showLoading(false);
  }
}

async function registerTarjeton(event) {
  event.preventDefault();
  
  const submitButton = event.target.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;
  
  submitButton.disabled = true;
  submitButton.textContent = 'Registrando...';
  showLoading(true);
  
  const formData = new FormData(event.target);
  
  const tarjetonData = {
    candidato_id: parseInt(formData.get('candidato_id')),
    numero_tarjeton: parseInt(formData.get('numero_tarjeton')),
    cargo: formData.get('cargo')
  };
  
  try {
    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(tarjetonData)
    });
    
    const data = await response.json();
    
    if (data.success) {
      showAlert(data.message || 'Tarjetón registrado exitosamente');
      event.target.reset();
    } else {
      showAlert(data.message || 'Error al registrar el tarjetón', 'error');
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

async function updateTarjeton(event) {
  event.preventDefault();
  
  const submitButton = event.target.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;
  
  submitButton.disabled = true;
  submitButton.textContent = 'Actualizando...';
  showLoading(true);
  
  const formData = new FormData(event.target);
  const tarjetonId = document.getElementById('edit-id').value;
  
  const tarjetonData = {
    candidato_id: parseInt(formData.get('candidato_id')),
    numero_tarjeton: parseInt(formData.get('numero_tarjeton')),
    cargo: formData.get('cargo')
  };
  
  try {
    const response = await fetch(`${API_BASE_URL}/${tarjetonId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(tarjetonData)
    });
    
    const data = await response.json();
    
    if (data.success) {
      showAlert(data.message || 'Tarjetón actualizado exitosamente');
      await showTarjetonesList();
    } else {
      showAlert(data.message || 'Error al actualizar el tarjetón', 'error');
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

async function deleteTarjeton(tarjetonId) {
  const tarjeton = allTarjetones.find(t => t.id == tarjetonId);
  
  if (!tarjeton) {
    showAlert('Tarjetón no encontrado', 'error');
    return;
  }
  
  const confirmMessage = `¿Estás seguro de que quieres eliminar el tarjetón #${tarjeton.numero_tarjeton} de ${tarjeton.nombre_candidato}?\n\nEsta acción no se puede deshacer.`;
  
  if (confirm(confirmMessage)) {
    showLoading(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/${tarjetonId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        showAlert(data.message || 'Tarjetón eliminado exitosamente');
        await loadTarjetones();
      } else {
        showAlert(data.message || 'Error al eliminar el tarjetón', 'error');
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
function searchTarjetones() {
  const searchTerm = document.getElementById('search-box').value.toLowerCase().trim();
  
}

  if (searchTerm === '') {
    filteredTarjetones = [...allTarjetones];
  } else {
    filteredTarjetones = allTarjetones.filter(tarjeton =>
      tarjeton.nombre_candidato.toLowerCase().includes(searchTerm) ||
      tarjeton.slogan.toLowerCase().includes(searchTerm) ||
      tarjeton.cargo.toLowerCase().includes(searchTerm) ||
      tarjeton.numero_tarjeton.toString().includes(searchTerm)
    );
    }