document.addEventListener('DOMContentLoaded', () => {
    const chatHistory = document.getElementById('chat-history');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const newChatBtn = document.getElementById('new-chat-btn');
    const newChatBtnMobile = document.getElementById('new-chat-btn-mobile');
    const chatList = document.getElementById('chat-list');
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const themeToggle = document.getElementById('theme-toggle');
    const welcomeScreen = document.getElementById('welcome-screen');

    let currentChatId = null;
    let chats = {};

    // Initialize
    loadChats();
    loadTheme();

    // Auto-focus input
    userInput.focus();

    // Event Listeners
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    userInput.addEventListener('input', autoResize);

    sendBtn.addEventListener('click', sendMessage);
    newChatBtn.addEventListener('click', createNewChat);
    if (newChatBtnMobile) newChatBtnMobile.addEventListener('click', createNewChat);

    if (menuToggle) {
        menuToggle.addEventListener('click', toggleSidebar);
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', toggleSidebar);
    }

    themeToggle.addEventListener('click', toggleTheme);

    // Example prompts click handlers
    document.querySelectorAll('.example-prompt').forEach(prompt => {
        prompt.addEventListener('click', () => {
            const text = prompt.querySelector('span').textContent;
            userInput.value = text;
            userInput.focus();
            autoResize();
        });
    });

    function autoResize() {
        userInput.style.height = 'auto';
        userInput.style.height = Math.min(userInput.scrollHeight, 200) + 'px';
    }

    async function sendMessage() {
        const query = userInput.value.trim();
        if (!query) return;

        // Create new chat if none exists
        if (!currentChatId) {
            createNewChat();
        }

        // Hide welcome screen
        if (welcomeScreen) {
            welcomeScreen.classList.add('hidden');
        }

        // Add User Message
        addMessage(query, 'user-message');
        userInput.value = '';
        autoResize();
        userInput.disabled = true;
        sendBtn.disabled = true;

        // Add Loading Indicator
        const loadingId = addLoadingIndicator();

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    query: query,
                    session_id: currentChatId
                })
            });

            const data = await response.json();

            // Remove loading
            removeMessage(loadingId);

            if (data.error) {
                addMessage('Sorry, something went wrong: ' + data.error, 'bot-message');
            } else {
                // Format the bot response
                let botHtml = `<div class="response-text">${formatText(data.answer)}</div>`;

                // Add sources if available
                if (data.sources && data.sources.length > 0) {
                    botHtml += `
                    <details class="source-box">
                        <summary class="source-header">
                            <svg class="book-icon" viewBox="0 0 24 24" fill="none" width="16" height="16">
                                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            View Reference Hadiths
                        </summary>
                        <div class="source-content">`;

                    data.sources.slice(0, 3).forEach(source => {
                        botHtml += `
                        <div class="source-item">
                            <div class="source-meta">
                                <span class="source-grade ${source.grade?.toLowerCase().includes('sahih') ? 'grade-authentic' : ''}">${source.grade || 'Hadith'}</span>
                            </div>
                            <div class="source-text">${source.english.substring(0, 150)}...</div>
                        </div>`;
                    });

                    botHtml += `</div></details>`;
                }

                addMessage(botHtml, 'bot-message', true);
            }

            // Update chat title if it's the first message
            if (chats[currentChatId] && chats[currentChatId].messages.length === 2) {
                updateChatTitle(currentChatId, query);
            }

        } catch (error) {
            removeMessage(loadingId);
            addMessage('Error connecting to server. Please try again.', 'bot-message');
            console.error(error);
        } finally {
            userInput.disabled = false;
            sendBtn.disabled = false;
            userInput.focus();
        }
    }

    function addMessage(content, className, isHtml = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${className}`;

        // Detect RTL text (Arabic/Urdu)
        const isRTL = /[\u0600-\u06FF\u0750-\u077F]/.test(content);
        if (isRTL) {
            msgDiv.setAttribute('dir', 'rtl');
        }

        if (isHtml) {
            msgDiv.innerHTML = content;
        } else {
            msgDiv.textContent = content;
        }

        chatHistory.appendChild(msgDiv);
        scrollToBottom();

        // Save to current chat
        if (currentChatId) {
            if (!chats[currentChatId].messages) {
                chats[currentChatId].messages = [];
            }
            chats[currentChatId].messages.push({
                content: content,
                className: className,
                isHtml: isHtml,
                timestamp: Date.now()
            });
            chats[currentChatId].updatedAt = Date.now();
            saveChats();
        }

        return msgDiv.id = 'msg-' + Date.now();
    }

    function addLoadingIndicator() {
        const id = 'loading-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message bot-message typing-indicator';
        msgDiv.id = id;
        msgDiv.innerHTML = `
            <div class="dot"></div>
            <div class="dot"></div>
            <div class="dot"></div>
        `;
        chatHistory.appendChild(msgDiv);
        scrollToBottom();
        return id;
    }

    function removeMessage(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function scrollToBottom() {
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    function formatText(text) {
        // Convert **bold** to <b>bold</b>
        text = text.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
        // Convert newlines to <br>
        text = text.replace(/\n/g, '<br>');
        return text;
    }

    // ============ CHAT SESSION MANAGEMENT ============

    function createNewChat() {
        const chatId = 'chat-' + Date.now();
        chats[chatId] = {
            id: chatId,
            title: 'New Chat',
            messages: [],
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        currentChatId = chatId;
        saveChats();
        renderChatList();
        clearChatDisplay();

        // Close sidebar on mobile
        if (window.innerWidth <= 768) {
            toggleSidebar();
        }
    }

    function switchChat(chatId) {
        currentChatId = chatId;
        renderChatList();
        loadChatMessages(chatId);

        // Close sidebar on mobile
        if (window.innerWidth <= 768) {
            toggleSidebar();
        }
    }

    function deleteChat(chatId, event) {
        event.stopPropagation();

        if (confirm('Are you sure you want to delete this chat?')) {
            delete chats[chatId];

            if (currentChatId === chatId) {
                currentChatId = null;
                clearChatDisplay();
            }

            saveChats();
            renderChatList();
        }
    }

    function updateChatTitle(chatId, firstMessage) {
        if (chats[chatId]) {
            // Generate title from first message (max 30 chars)
            chats[chatId].title = firstMessage.substring(0, 30) + (firstMessage.length > 30 ? '...' : '');
            saveChats();
            renderChatList();
        }
    }

    function loadChatMessages(chatId) {
        clearChatDisplay();

        const chat = chats[chatId];
        if (chat && chat.messages) {
            chat.messages.forEach(msg => {
                const msgDiv = document.createElement('div');
                msgDiv.className = `message ${msg.className}`;

                if (msg.isHtml) {
                    msgDiv.innerHTML = msg.content;
                } else {
                    msgDiv.textContent = msg.content;
                }

                chatHistory.appendChild(msgDiv);
            });
            scrollToBottom();
        }
    }

    function clearChatDisplay() {
        chatHistory.innerHTML = '';
        if (welcomeScreen) {
            welcomeScreen.classList.remove('hidden');
            chatHistory.appendChild(welcomeScreen);
        }
    }

    function renderChatList() {
        chatList.innerHTML = '';

        // Sort chats by updated time (newest first)
        const sortedChats = Object.values(chats).sort((a, b) => b.updatedAt - a.updatedAt);

        sortedChats.forEach(chat => {
            const chatItem = document.createElement('div');
            chatItem.className = `chat-item ${chat.id === currentChatId ? 'active' : ''}`;
            chatItem.onclick = () => switchChat(chat.id);

            const date = new Date(chat.updatedAt);
            const dateStr = formatDate(date);

            chatItem.innerHTML = `
                <div class="chat-item-content">
                    <div class="chat-item-title">${chat.title}</div>
                    <div class="chat-item-date">${dateStr}</div>
                </div>
                <div class="chat-item-actions">
                    <button class="chat-delete-btn" onclick="event.stopPropagation(); deleteChat('${chat.id}', event)">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                </div>
            `;

            chatList.appendChild(chatItem);
        });
    }

    function formatDate(date) {
        const now = new Date();
        const diff = now - date;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days === 0) {
            return 'Today';
        } else if (days === 1) {
            return 'Yesterday';
        } else if (days < 7) {
            return `${days} days ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    function saveChats() {
        try {
            localStorage.setItem('hadithBotChats', JSON.stringify(chats));
            localStorage.setItem('hadithBotCurrentChat', currentChatId);
        } catch (e) {
            console.error('Error saving chats:', e);
        }
    }

    function loadChats() {
        try {
            const savedChats = localStorage.getItem('hadithBotChats');
            const savedCurrentChat = localStorage.getItem('hadithBotCurrentChat');

            if (savedChats) {
                chats = JSON.parse(savedChats);
                renderChatList();
            }

            if (savedCurrentChat && chats[savedCurrentChat]) {
                currentChatId = savedCurrentChat;
                loadChatMessages(currentChatId);
                renderChatList();
            }
        } catch (e) {
            console.error('Error loading chats:', e);
        }
    }

    // Make deleteChat available globally for inline onclick
    window.deleteChat = deleteChat;

    // ============ THEME MANAGEMENT ============

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('hadithBotTheme', newTheme);
    }

    function loadTheme() {
        const savedTheme = localStorage.getItem('hadithBotTheme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    // ============ MOBILE SIDEBAR ============

    function toggleSidebar() {
        sidebar.classList.toggle('active');
        sidebarOverlay.classList.toggle('active');
    }
});
