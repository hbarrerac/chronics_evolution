document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');
    const btnText = document.getElementById('btnText');
    const btnLoader = document.getElementById('btnLoader');

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        
        // Validación básica
        if (!username || !password) {
            showError('Por favor completa todos los campos');
            return;
        }
        
        // Mostrar loading
        setLoading(true);
        
        try {
            const response = await fetch('../utils/auth.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'login',
                    username: username,
                    password: password
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Redirigir al dashboard
                window.location.href = '../dashboard.php';
            } else {
                showError(data.message || 'Error en el inicio de sesión');
            }
        } catch (error) {
            showError('Error de conexión. Intenta nuevamente.');
            console.error('Login error:', error);
        } finally {
            setLoading(false);
        }
    });
    
    function setLoading(loading) {
        if (loading) {
            btnText.style.display = 'none';
            btnLoader.style.display = 'block';
            loginForm.querySelector('button').disabled = true;
        } else {
            btnText.style.display = 'block';
            btnLoader.style.display = 'none';
            loginForm.querySelector('button').disabled = false;
        }
    }
    
    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        
        // Ocultar mensaje después de 5 segundos
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    }
    
    // Limpiar error al empezar a escribir
    document.getElementById('username').addEventListener('input', hideError);
    document.getElementById('password').addEventListener('input', hideError);
    
    function hideError() {
        errorMessage.style.display = 'none';
    }
});