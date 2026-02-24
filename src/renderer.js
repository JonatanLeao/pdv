// Window Controls
document.getElementById('minimizeBtn').addEventListener('click', () => {
    window.electronAPI.minimize();
});

document.getElementById('closeBtn').addEventListener('click', () => {
    window.electronAPI.close();
});

// Digital Clock
function updateClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour12: false });
    const dateStr = now.toLocaleDateString('pt-BR');
    const display = document.getElementById('currentDateTime');
    if (display) display.innerText = `${timeStr} | ${dateStr}`;
}

setInterval(updateClock, 1000);
updateClock();

// Modal Controls
const adminModal = document.getElementById('adminModal');
const adminTrigger = document.getElementById('adminTrigger');
const closeAdminBtn = document.getElementById('closeAdminBtn');

adminTrigger.addEventListener('click', () => {
    adminModal.style.display = 'flex';
});

closeAdminBtn.addEventListener('click', () => {
    adminModal.style.display = 'none';
});

// Admin Tab Switching
const menuItems = document.querySelectorAll('.menu-item');
const tabContents = document.querySelectorAll('.tab-content');

menuItems.forEach(item => {
    item.addEventListener('click', () => {
        const targetTab = item.getAttribute('data-tab');

        // Update active menu
        menuItems.forEach(mi => mi.classList.remove('active'));
        item.classList.add('active');

        // Update active content
        tabContents.forEach(tc => {
            tc.classList.remove('active');
            if (tc.id === targetTab) tc.classList.add('active');
        });
    });
});

// Cash Operations Check
async function checkCashStatus() {
    const cashSession = await window.electronAPI.getCashStatus();
    const statusBanner = document.querySelector('.status-banner');

    if (cashSession) {
        statusBanner.innerText = 'CAIXA OCUPADO / VENDA';
        statusBanner.style.backgroundColor = '#3b82f6'; // Blue for active session
    } else {
        statusBanner.innerText = 'CAIXA LIVRE / FECHADO';
        statusBanner.style.backgroundColor = '#ef4444'; // Red for closed
    }
}

checkCashStatus();

// Abertura de Caixa Mock Implementation
document.getElementById('btnAbertura').addEventListener('click', async () => {
    const confirm = window.confirm('Deseja abrir o caixa com R$ 100,00 iniciais?');
    if (confirm) {
        await window.electronAPI.openCash({ userId: 1, initialValue: 100 });
        alert('Caixa aberto com sucesso!');
        adminModal.style.display = 'none';
        checkCashStatus();
    }
});

// Gaveta Log Implementation
document.getElementById('btnGaveta').addEventListener('click', async () => {
    await window.electronAPI.addLog({ userId: 1, action: 'ABRIR_GAVETA', details: 'Abertura manual via painel' });
    alert('Comando "Abrir Gaveta" enviado para a impressora e registrado em log.');
});

// Initial Focus
document.getElementById('productSearch').focus();
