(function () {
  var SUPABASE_URL = 'https://spzujjbaqcvmgidsqavv.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_8RKB8rismgR2dQocpDERLA_Qdq6_Thi';

  if (!window.supabase) {
    showFatalMessage('Не удалось загрузить клиент авторизации.');
    return;
  }

  var supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  var dialog = document.getElementById('authDialog');
  var form = document.getElementById('authForm');
  var authBtn = document.getElementById('authBtn');
  var closeBtn = document.getElementById('authClose');
  var signInTab = document.getElementById('signInTab');
  var signUpTab = document.getElementById('signUpTab');
  var title = document.getElementById('authTitle');
  var email = document.getElementById('authEmail');
  var password = document.getElementById('authPassword');
  var submit = document.getElementById('authSubmit');
  var message = document.getElementById('authMessage');
  var mode = 'signin';

  function showFatalMessage(text) {
    var button = document.getElementById('authBtn');
    if (button) {
      button.textContent = 'Вход недоступен';
      button.disabled = true;
    }
  }

  function setMessage(text, kind) {
    message.textContent = text;
    message.className = 'auth-message' + (kind ? ' ' + kind : '');
    message.hidden = false;
  }

  function clearMessage() {
    message.hidden = true;
    message.textContent = '';
  }

  function setMode(nextMode) {
    mode = nextMode;
    var signingUp = mode === 'signup';
    signInTab.classList.toggle('active', !signingUp);
    signUpTab.classList.toggle('active', signingUp);
    signInTab.setAttribute('aria-selected', signingUp ? 'false' : 'true');
    signUpTab.setAttribute('aria-selected', signingUp ? 'true' : 'false');
    title.textContent = signingUp ? 'Регистрация' : 'Вход в аккаунт';
    submit.textContent = signingUp ? 'Создать аккаунт' : 'Войти';
    password.autocomplete = signingUp ? 'new-password' : 'current-password';
    clearMessage();
  }

  function openAuth() {
    clearMessage();
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
      email.focus();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeAuth() {
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  function updateUser(user) {
    if (user) {
      authBtn.textContent = 'Выйти';
      authBtn.dataset.loggedIn = 'true';
      authBtn.title = user.email || 'Аккаунт';
    } else {
      authBtn.textContent = 'Войти';
      authBtn.dataset.loggedIn = 'false';
      authBtn.removeAttribute('title');
    }
  }

  authBtn.addEventListener('click', function () {
    if (authBtn.dataset.loggedIn === 'true') {
      supabase.auth.signOut().then(function (result) {
        if (result.error) {
          setMessage(result.error.message, 'error');
          openAuth();
        }
      });
    } else {
      setMode('signin');
      openAuth();
    }
  });

  closeBtn.addEventListener('click', closeAuth);
  signInTab.addEventListener('click', function () { setMode('signin'); });
  signUpTab.addEventListener('click', function () { setMode('signup'); });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) closeAuth();
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    submit.disabled = true;
    clearMessage();

    try {
      var result;
      if (mode === 'signup') {
        result = await supabase.auth.signUp({
          email: email.value.trim(),
          password: password.value
        });
      } else {
        result = await supabase.auth.signInWithPassword({
          email: email.value.trim(),
          password: password.value
        });
      }

      if (result.error) {
        setMessage(result.error.message, 'error');
        return;
      }

      if (mode === 'signup' && !result.data.session) {
        setMessage('Аккаунт создан. Проверьте email и подтвердите регистрацию.', 'success');
        return;
      }

      closeAuth();
      form.reset();
    } catch (error) {
      setMessage(error.message || 'Не удалось выполнить запрос.', 'error');
    } finally {
      submit.disabled = false;
    }
  });

  supabase.auth.getSession().then(function (result) {
    updateUser(result.data.session && result.data.session.user);
  });

  supabase.auth.onAuthStateChange(function (_event, session) {
    updateUser(session && session.user);
  });
})();
