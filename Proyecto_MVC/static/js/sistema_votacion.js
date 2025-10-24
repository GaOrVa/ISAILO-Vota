let candidatos = [];
let selectedVotes = {
  personero: null,
  contralor: null,
  cabildante: null
};

function showLoading(show = true) {
  document.getElementById('loading').style.display = show ? 'block' : 'none';
}

function showAlert(message, type = 'info') {
  const container = document.getElementById('alert-container');
  const alert = document.createElement('div');
  alert.className = `alert alert-${type}`;
  alert.textContent = message;
  
  container.appendChild(alert);
  
  setTimeout(() => {
    alert.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => alert.remove(), 300);
  }, 4000);
}

function hideAllSections() {
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('voting-form').style.display = 'none';
  document.getElementById('candidates-view').style.display = 'none';
  document.getElementById('results-view').style.display = 'none';
}

function showMainMenu() {
  hideAllSections();
  document.getElementById('main-menu').style.display = 'grid';
  document.getElementById('main-title').textContent = 'Sistema de Votación Estudiantil';
}

async function loadCandidates() {
  try {
    showLoading(true);
    const response = await fetch('/api/candidatos');
    const data = await response.json();
    
    if (data.success) {
      candidatos = data.data;
      return true;
    } else {
      showAlert('Error al cargar candidatos: ' + data.message, 'error');
      return false;
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error de conexión al cargar candidatos', 'error');
    return false;
  } finally {
    showLoading(false);
  }
}

async function showVotingForm() {
  if (candidatos.length === 0) {
    const loaded = await loadCandidates();
    if (!loaded) return;
  }
  
  hideAllSections();
  document.getElementById('voting-form').style.display = 'block';
  document.getElementById('main-title').textContent = ' Realizar Votación';
  
  selectedVotes = { personero: null, contralor: null, cabildante: null };
  
  renderCandidatesByPosition('personero');
  renderCandidatesByPosition('contralor');
  renderCandidatesByPosition('cabildante');
  
  updateVoteSummary();
}

function renderCandidatesByPosition(cargo) {
  const container = document.getElementById(`${cargo}-candidates`);
  const candidatosCargo = candidatos.filter(c => c.cargo === cargo);
  
  if (candidatosCargo.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: #718096;">No hay candidatos registrados para este cargo.</p>';
    return;
  }
  
  container.innerHTML = candidatosCargo.map(candidato => `
    <div class="candidate-card" onclick="selectCandidate('${cargo}', ${candidato.id})">
      <input type="radio" name="${cargo}" value="${candidato.id}" id="candidato-${candidato.id}">
      <div class="candidate-photo">${candidato.nombre.charAt(0)}</div>
      <div class="candidate-name">${candidato.nombre}</div>
      <div class="candidate-slogan">"${candidato.slogan}"</div>
    </div>
  `).join('');
}

function selectCandidate(cargo, candidatoId) {
  selectedVotes[cargo] = candidatoId;
  
  const cards = document.querySelectorAll(`#${cargo}-candidates .candidate-card`);
  cards.forEach(card => card.classList.remove('selected'));
  
  const radio = document.getElementById(`candidato-${candidatoId}`);
  if (radio) {
    radio.checked = true;
    radio.closest('.candidate-card').classList.add('selected');
  }
  
  updateVoteSummary();
}

function updateVoteSummary() {
  const summary = document.getElementById('vote-summary');
  const content = document.getElementById('summary-content');
  const submitBtn = document.getElementById('submit-vote-btn');
  
  const allSelected = selectedVotes.personero && selectedVotes.contralor && selectedVotes.cabildante;
  
  if (allSelected) {
    summary.style.display = 'block';
    submitBtn.disabled = false;
    
    const personero = candidatos.find(c => c.id === selectedVotes.personero);
    const contralor = candidatos.find(c => c.id === selectedVotes.contralor);
    const cabildante = candidatos.find(c => c.id === selectedVotes.cabildante);
    
    content.innerHTML = `
      <div class="summary-item">
        <span class="summary-cargo">Personero:</span>
        <span class="summary-candidate">${personero.nombre}</span>
      </div>
      <div class="summary-item">
        <span class="summary-cargo">Contralor:</span>
        <span class="summary-candidate">${contralor.nombre}</span>
      </div>
      <div class="summary-item">
        <span class="summary-cargo">Cabildante:</span>
        <span class="summary-candidate">${cabildante.nombre}</span>
      </div>
    `;
  } else {
    summary.style.display = 'none';
    submitBtn.disabled = true;
  }
}

async function submitVote(event) {
  event.preventDefault();
  
  if (!selectedVotes.personero || !selectedVotes.contralor || !selectedVotes.cabildante) {
    showAlert('Debes seleccionar un candidato para cada cargo', 'error');
    return;
  }
  
  if (!confirm('¿Estás seguro de confirmar tu voto? Una vez enviado no podrás modificarlo.')) {
    return;
  }
  
  try {
    showLoading(true);
    
    const response = await fetch('/api/votacion/votar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        personero: selectedVotes.personero,
        contralor: selectedVotes.contralor,
        cabildante: selectedVotes.cabildante
      })
    });
    
    const data = await response.json();
    
    if (data.success) {
      showAlert(data.message, 'success');
      selectedVotes = { personero: null, contralor: null, cabildante: null };
      setTimeout(() => {
        showMainMenu();
      }, 2000);
    } else {
      showAlert('Error: ' + data.message, 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error de conexión al enviar voto', 'error');
  } finally {
    showLoading(false);
  }
}

async function showCandidates() {
  if (candidatos.length === 0) {
    const loaded = await loadCandidates();
    if (!loaded) return;
  }
  
  hideAllSections();
  document.getElementById('candidates-view').style.display = 'block';
  document.getElementById('main-title').textContent = '👥 Candidatos Registrados';
  
  const container = document.getElementById('candidates-container');
  
  const cargosOrder = ['personero', 'contralor', 'cabildante'];
  const cargosNames = {
    personero: ' PERSONERO ESTUDIANTIL',
    contralor: ' CONTRALOR ESTUDIANTIL',
    cabildante: 'CABILDANTE ESTUDIANTIL'
  };
  
  container.innerHTML = cargosOrder.map(cargo => {
    const candidatosCargo = candidatos.filter(c => c.cargo === cargo);
    
    return `
      <div class="cargo-section">
        <h3 class="cargo-title">${cargosNames[cargo]}</h3>
        <div class="candidates-grid">
          ${candidatosCargo.length === 0 
            ? '<p style="text-align: center; color: #718096;">No hay candidatos registrados para este cargo.</p>'
            : candidatosCargo.map(candidato => `
            <div class="candidate-card" style="cursor: default;">
              <div class="candidate-photo">${candidato.nombre.charAt(0)}</div>
              <div class="candidate-name">${candidato.nombre}</div>
              <div class="candidate-slogan">"${candidato.slogan}"</div>
              ${candidato.propuestas ? `
                <div class="candidate-propuestas">
                  <h5>📋 Propuestas:</h5>
                  <p>${candidato.propuestas}</p>
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}

async function showResults() {
  try {
    showLoading(true);
    const response = await fetch('/api/votacion/resultados');
    const data = await response.json();
    
    if (!data.success) {
      showAlert('Error al cargar resultados: ' + data.message, 'error');
      return;
    }
    
    hideAllSections();
    document.getElementById('results-view').style.display = 'block';
    document.getElementById('main-title').textContent = '📊 Resultados de Votación';
    
    const totalVotes = document.getElementById('total-votes');
    totalVotes.textContent = `Total de votos registrados: ${data.total_votos}`;
    
    const container = document.getElementById('results-container');
    
    const cargosOrder = ['personero', 'contralor', 'cabildante'];
    const cargosNames = {
      personero: ' PERSONERO ESTUDIANTIL',
      contralor: ' CONTRALOR ESTUDIANTIL',
      cabildante: ' CABILDANTE ESTUDIANTIL'
    };
    
    container.innerHTML = cargosOrder.map(cargo => {
      const resultadosCargo = data.resultados.filter(r => r.cargo === cargo);
      const totalVotosCargo = resultadosCargo.reduce((sum, r) => sum + r.votos, 0);
      
      return `
        <div class="result-cargo">
          <h4>${cargosNames[cargo]}</h4>
          ${resultadosCargo.length === 0 
            ? '<p style="text-align: center; color: #718096;">No hay votos registrados para este cargo.</p>'
            : resultadosCargo.map((resultado, index) => {
            const porcentaje = totalVotosCargo > 0 
              ? ((resultado.votos / totalVotosCargo) * 100).toFixed(1) 
              : 0;
            
            const isWinner = index === 0 && resultado.votos > 0;
            
            return `
              <div class="result-item" style="${isWinner ? 'border: 3px solid #10b981;' : ''}">
                <div class="result-candidate">
                  ${isWinner ? '. ' : ''}${resultado.nombre}
                </div>
                <div class="result-stats">
                  <div class="result-votes">${resultado.votos} votos</div>
                  <div class="result-bar-container">
                    <div class="result-bar" style="width: ${porcentaje}%"></div>
                  </div>
                  <div class="result-percentage">${porcentaje}%</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('Error:', error);
    showAlert('Error de conexión al cargar resultados', 'error');
  } finally {
    showLoading(false);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  showMainMenu();
  loadCandidates();
});