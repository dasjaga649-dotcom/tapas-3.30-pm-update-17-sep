// Element references
const chatContainer = document.getElementById('chat-container');
const introSection = document.getElementById('intro-section');
const toggleButton = document.getElementById('toggle-view');
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const userPromptInput = document.getElementById('user-prompt');
const overflowButton = document.getElementById('overflow-button');
const overflowMenu = document.getElementById('overflow-menu');
const restartBtn = document.getElementById('restart-convo');
const downloadPdfBtn = document.getElementById('download-pdf');

// State variables
let isDesktopView = false;
let sessionId = localStorage.getItem('tapasSessionId');
if (!sessionId) {
    sessionId = 'user_' + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('tapasSessionId', sessionId);
}

// Function to show a modal with a message
const showModal = (text) => {
    document.getElementById('modal-text').innerText = text;
    document.getElementById('modal').classList.remove('hidden');
};

// Helper to add the default welcome message
const addWelcomeMessage = () => {
    const wrapper = document.createElement('div');
    wrapper.className = 'flex items-start';
    wrapper.innerHTML = `
        <div class="bg-white p-3 rounded-2xl shadow-sm max-w-[80%]">
            <p class="text-gray-800 text-sm">Hello! How can I help you plan your next trip today?</p>
        </div>`;
    chatMessages.appendChild(wrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
};

// Restart conversation: clear messages and reset session id
const restartConversation = () => {
    chatMessages.innerHTML = '';
    sessionId = 'user_' + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('tapasSessionId', sessionId);
    addWelcomeMessage();
    userPromptInput.value = '';
};

// Download chat as PDF via print
const downloadChatPdf = async () => {
    try {
        if (!window.html2pdf) throw new Error('html2pdf not available');

        // Build printable content
        const wrapper = document.createElement('div');
        wrapper.className = 'print-transcript-wrapper';
        wrapper.style.background = '#ffffff';
        wrapper.style.padding = '24pt';
        wrapper.style.maxWidth = '800px';
        wrapper.style.margin = '0 auto';
        wrapper.innerHTML = `
          <style>
            .pt-header{display:flex;align-items:center;gap:12pt;margin-bottom:12pt}
            .pt-title{font-size:16pt;font-weight:700;color:#111827;margin:0}
            .pt-meta{font-size:9pt;color:#6b7280;margin:2pt 0 0}
            .pt-logo{height:36pt;width:auto}
            .pt-bubble{margin:10pt 0;padding:10pt 12pt;border-radius:12pt;box-shadow:0 1px 2px rgba(0,0,0,.05)}
            .pt-bot{background:#ffffff;border:1px solid #e5e7eb}
            .pt-user{background:#3b82f6;color:#ffffff}
            .pt-bubble img{max-width:100%;border-radius:8pt}
          </style>
          <div class="pt-header">
            <img class="pt-logo" src="https://cdn.builder.io/api/v1/image/assets%2F82c0001c5b3640cb80e6ddfae3607779%2Fc6120727ebef4118a2235d13cbf9dfcb?format=webp&width=400" crossorigin="anonymous"/>
            <div>
              <h1 class="pt-title">AI⚡Hutech – Chat Transcript</h1>
              <p class="pt-meta">Generated on ${new Date().toLocaleString()}</p>
            </div>
          </div>`;

        const content = document.createElement('div');
        content.className = 'pt-content';

        // Clone messages into styled bubbles
        Array.from(chatMessages.children).forEach((row) => {
            const bubble = row.querySelector('div');
            if (!bubble) return;
            const isUser = row.classList.contains('justify-end');
            const clone = bubble.cloneNode(true);
            // Unhide overflowing content and ensure images are CORS-enabled
            clone.style.overflow = 'visible';
            clone.querySelectorAll('*').forEach(el => { el.style.overflow = 'visible'; });
            clone.querySelectorAll('img').forEach(img => { img.setAttribute('crossorigin','anonymous'); img.style.maxWidth = '100%'; });

            const wrap = document.createElement('div');
            wrap.className = `pt-bubble ${isUser ? 'pt-user' : 'pt-bot'}`;
            wrap.appendChild(clone);
            content.appendChild(wrap);
        });

        wrapper.appendChild(content);
        document.body.appendChild(wrapper);

        const opt = {
            margin: [20, 15, 20, 15],
            filename: 'chat-transcript.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
            jsPDF: { unit: 'pt', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: ['css', 'legacy'] }
        };

        await html2pdf().from(wrapper).set(opt).save();
        document.body.removeChild(wrapper);
    } catch (e) {
        console.error('PDF generation failed', e);
        alert('Unable to generate PDF automatically in this browser.');
    }
};

// Function to convert markdown-like text to HTML
// Now uses the imported 'marked' library
const markdownToHtml = (markdown) => {
    return marked.parse(markdown);
};

// Function to create and append a chat message bubble
const createMessageBubble = (text, isUser) => {
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = `flex ${isUser ? 'justify-end' : 'justify-start'}`;
    const messageDiv = document.createElement('div');
    if (isUser) {
        messageDiv.className = 'bg-blue-500 text-white p-3 rounded-2xl shadow-md max-w-[80%]';
        messageDiv.textContent = text; // Use textContent for user input to prevent XSS
    } else {
        messageDiv.className = 'bg-white text-gray-800 p-3 rounded-2xl shadow-md max-w-[80%] markdown-body';
        messageDiv.innerHTML = markdownToHtml(text);
    }
    
    bubbleDiv.appendChild(messageDiv);
    chatMessages.appendChild(bubbleDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
};

// Function to show a loading spinner
const createLoadingIndicator = () => {
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'flex items-start';
    loaderDiv.innerHTML = `
        <div class="bg-white p-3 rounded-2xl shadow-md">
            <div class="loader"></div>
        </div>
    `;
    chatMessages.appendChild(loaderDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return loaderDiv;
};

// The imported rendering functions
// Assume these are imported from their respective files
import { renderFlights } from './flights.js';
import { renderHotels } from './hotels.js';
import { renderAttractions } from './attractions.js';
import { renderItinerary } from './itinerary.js';


// Function to process a JSON response and render the correct data
const processMessage = (jsonResponse) => {
    const data = JSON.parse(jsonResponse);

    // Regular expression to find and remove the placeholders
    const placeholderRegex = /\[(flightData|hotelData|attractionsData|itineraryData)\]/g;

    // Ensure text is a string before operating on it
    const text = typeof data.text === 'string' ? data.text : '';

    // Remove the placeholders from the text
    const cleanedText = text ? text.replace(placeholderRegex, '').trim() : '';

    // First, render the text part if it exists and is not empty after cleaning
    if (cleanedText) {
        createMessageBubble(cleanedText, false);
    }

    // Then, render the cards based on the presence of data
    if (data.dbData || data.itineraryData) {
        if (text.includes('[flightData]') && data.dbData) {
            renderFlights(data.dbData, !isDesktopView, chatMessages);
        } else if (text.includes('[hotelData]') && data.dbData) {
            renderHotels(data.dbData, !isDesktopView, chatMessages);
        } else if (text.includes('[attractionsData]') && data.dbData) {
            renderAttractions(data.dbData, !isDesktopView, chatMessages);
        } else if (data.itineraryData) {
            renderItinerary(data.itineraryData, !isDesktopView, chatMessages);
        }
    }
};

// Event listener for the chat form submission
// Close overflow menu helper
const closeOverflow = () => {
    if (overflowMenu) overflowMenu.classList.add('hidden');
    if (overflowButton) overflowButton.setAttribute('aria-expanded', 'false');
};

// Overflow button toggle
if (overflowButton && overflowMenu) {
    overflowButton.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = overflowMenu.classList.contains('hidden');
        if (isHidden) {
            overflowMenu.classList.remove('hidden');
            overflowButton.setAttribute('aria-expanded', 'true');
        } else {
            closeOverflow();
        }
    });

    document.addEventListener('click', (e) => {
        if (!overflowMenu.contains(e.target) && e.target !== overflowButton) {
            closeOverflow();
        }
    });
}

// Hook actions
if (restartBtn) restartBtn.addEventListener('click', () => { closeOverflow(); restartConversation(); });
if (downloadPdfBtn) downloadPdfBtn.addEventListener('click', () => { closeOverflow(); downloadChatPdf(); });

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userPrompt = userPromptInput.value.trim();
    if (userPrompt === '') return;

    createMessageBubble(userPrompt, true);
    userPromptInput.value = '';

    const loader = createLoadingIndicator();

    try {
        const response = await fetch('http://localhost:3000/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                sessionId: sessionId,
                userPrompt: userPrompt
            }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const responseData = await response.json();
        loader.remove();
        processMessage(JSON.stringify(responseData));
    } catch (error) {
        console.error('API call failed:', error);
        loader.remove();
        createMessageBubble('Oops! Something went wrong. Please try again later.', false);
    }
});

// Event listener for the toggle button
toggleButton.addEventListener('click', () => {
    if (window.innerWidth < 768 && !isDesktopView) {
        showModal("The desktop view is available on larger screens.");
        return;
    }

    isDesktopView = !isDesktopView;
    if (isDesktopView) {
        chatContainer.classList.add('desktop-view', 'chat-centered');
        chatContainer.classList.remove('phone-view', 'chat-right-align');
        introSection.classList.add('hide-intro');
        toggleButton.innerHTML = '<i class="fas fa-mobile-alt text-sm"></i>';
    } else {
        chatContainer.classList.remove('desktop-view', 'chat-centered');
        chatContainer.classList.add('phone-view', 'chat-right-align');
        introSection.classList.remove('hide-intro');
        toggleButton.innerHTML = '<i class="fas fa-desktop text-sm"></i>';
    }

    const messages = [...chatMessages.children];
    chatMessages.innerHTML = '';
    messages.forEach(msg => chatMessages.appendChild(msg));
    chatMessages.scrollTop = chatMessages.scrollHeight;
});

// Initialize state on page load based on screen size
window.addEventListener('load', () => {
    if (window.innerWidth >= 768) {
        chatContainer.classList.add('transition-width');
        introSection.classList.add('transition-all');
        isDesktopView = false;
        chatContainer.classList.add('phone-view', 'chat-right-align');
        chatContainer.classList.remove('desktop-view', 'chat-centered');
        introSection.classList.remove('hide-intro');
        toggleButton.innerHTML = '<i class="fas fa-desktop text-sm"></i>';
    } else {
        isDesktopView = false;
        chatContainer.classList.add('phone-view');
        introSection.classList.add('hide-intro');
        toggleButton.innerHTML = '<i class="fas fa-desktop text-sm"></i>';
    }

    // Attach click handlers to quick-reply buttons (if present in static markup)
    // Create an inline flight search form inside the chat (with iOS-style wheel picker)
    const createInlineFlightForm = () => {
        // Remove any existing inline forms
        const existing = chatMessages.querySelector('.inline-flight-form-row');
        if (existing) existing.remove();

        const row = document.createElement('div');
        row.className = 'inline-flight-form-row flex items-start w-full';

        row.innerHTML = `
            <div class="bg-white p-4 rounded-2xl shadow-sm max-w-[90%] w-full flight-form-card">
                <form class="flight-form space-y-3">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div class="relative source-select">
                            <label class="input-label text-xs text-gray-600 mb-1 block">From</label>
                            <input name="source" class="source-input border rounded-md p-2 w-full" placeholder="From (e.g. JFK)" value="JFK" required autocomplete="off" />
                            <div class="source-dropdown hidden absolute left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg max-h-56 overflow-y-auto z-40">
                                <div class="px-4 py-2 text-xs text-gray-500 font-semibold">POPULAR CITIES</div>
                                <ul class="source-options"></ul>
                            </div>
                        </div>
                        <div>
                            <label class="input-label text-xs text-gray-600 mb-1 block">To</label>
                            <input name="destination" class="border rounded-md p-2 w-full" placeholder="Destination (e.g. LAX)" value="LAX" required />
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-start">
                        <div class="ios-picker-wrapper col-span-2">
                            <label class="input-label text-xs text-gray-600 mb-1 block">Departure Date</label>
                            <div class="ios-picker mt-2">
                                <div class="picker-column" data-type="month"></div>
                                <div class="picker-column" data-type="day"></div>
                                <div class="picker-column" data-type="year"></div>
                                <div class="picker-center-indicator"></div>
                            </div>
                            <div class="selected-date mt-2 text-sm text-gray-600" aria-live="polite"></div>
                            <input type="hidden" name="departureDate" class="departure-date-hidden" value="" />
                        </div>
                        <div>
                            <label class="input-label text-xs text-gray-600 mb-1 block">Adults</label>
                            <input name="adults" type="number" min="1" class="border rounded-md p-2 w-full" value="1" required />
                        </div>
                    </div>
                    <div class="flex items-center gap-2 justify-end">
                        <button type="button" class="cancel-flight bg-gray-100 text-gray-700 px-3 py-1 rounded-md">Cancel</button>
                        <button type="submit" class="submit-flight bg-blue-500 text-white px-4 py-1 rounded-md">Search Flights</button>
                    </div>
                </form>
            </div>
        `;

        chatMessages.appendChild(row);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Initialize iOS-style picker starting from today (no past dates allowed)
        initIosPickerV2(row);
        // Initialize source dropdown
        initSourceDropdown(row);

        const form = row.querySelector('.flight-form');
        const cancelBtn = row.querySelector('.cancel-flight');

        cancelBtn.addEventListener('click', () => { row.remove(); });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(form);

            const todayStr = new Date().toISOString().slice(0,10);
            const departureDate = getIosPickerDate(row) || (formData.get('departureDate') || todayStr);

            const payload = {
                source: formData.get('source') || 'JFK',
                destination: formData.get('destination') || 'LAX',
                departureDate: departureDate,
                adults: parseInt(formData.get('adults')) || 1
            };

            // show user's submission as a user bubble
            createMessageBubble(`Flight search: ${payload.source} → ${payload.destination} (${payload.departureDate}) - ${payload.adults} adult(s)`, true);

            // show loader inside messages
            const loader = createLoadingIndicator();

            try {
                const resp = await fetch('http://localhost:8000/tools/fetchFlights', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!resp.ok) throw new Error(`Server error: ${resp.status}`);
                const json = await resp.json();

                // remove inline form and loader
                row.remove();
                loader.remove();

                // display JSON response as a formatted code block
                const codeBlock = '```json\n' + JSON.stringify(json, null, 2) + '\n```';
                createMessageBubble(codeBlock, false);
            } catch (err) {
                console.error('Flight fetch failed', err);
                loader.remove();
                createMessageBubble('Unable to fetch flights. Please try again later.', false);
            }
        });
    };

    // Initialize an iOS-style picker inside given container row (improved for full range and circular feel)
    const initIosPicker = (row, defaultDateStr) => {
        const picker = row.querySelector('.ios-picker');
        if (!picker) return;

        const monthCol = picker.querySelector('.picker-column[data-type="month"]');
        const dayCol = picker.querySelector('.picker-column[data-type="day"]');
        const yearCol = picker.querySelector('.picker-column[data-type="year"]');

        const baseMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const repeat = 8; // repeat months to create long scrollable list
        const monthsList = [];
        for (let r=0;r<repeat;r++) monthsList.push(...baseMonths);

        const baseDays = Array.from({length:31}, (_,i)=>String(i+1));
        const dayRepeat = 8;
        const daysList = [];
        for (let r=0;r<dayRepeat;r++) daysList.push(...baseDays);

        // create a wide year range (e.g., +/- 50 years)
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let y = currentYear - 50; y <= currentYear + 50; y++) years.push(y);

        // Fill columns with long lists
        monthCol.innerHTML = monthsList.map(m => `<div class="picker-item">${m}</div>`).join('');
        dayCol.innerHTML = daysList.map(d => `<div class="picker-item">${d}</div>`).join('');
        yearCol.innerHTML = years.map(y => `<div class="picker-item">${y}</div>`).join('');

        // Helper to snap to nearest item and mark centered
        const snap = (col, baseLen) => {
            const item = col.querySelector('.picker-item');
            if (!item) return;
            const itemHeight = item.offsetHeight;
            const index = Math.round(col.scrollTop / itemHeight);
            col.scrollTo({ top: index * itemHeight, behavior: 'smooth' });
            setTimeout(() => {
                const items = Array.from(col.querySelectorAll('.picker-item'));
                items.forEach((it, i) => it.classList.toggle('centered', i === index));
            }, 140);
        };

        [monthCol, dayCol, yearCol].forEach(col => {
            col.addEventListener('scroll', () => {
                if (col._snapTimeout) clearTimeout(col._snapTimeout);
                col._snapTimeout = setTimeout(() => snap(col), 120);
            });
        });

        // parse default
        let def = null;
        if (defaultDateStr) {
            const parts = defaultDateStr.split('-');
            if (parts.length === 3) def = { year: parseInt(parts[0],10), month: parseInt(parts[1],10), day: parseInt(parts[2],10) };
        }

        // Wait for paint to set initial positions
        requestAnimationFrame(() => {
            const item = monthCol.querySelector('.picker-item');
            if (!item) return;
            const itemHeight = item.offsetHeight;

            const baseMonthLen = baseMonths.length;
            const baseDayLen = baseDays.length;

            const middleRepeatIndex = Math.floor(repeat/2) * baseMonthLen; // middle block offset

            const setColIndex = (col, idx) => { col.scrollTop = idx * itemHeight; };

            if (def) {
                const monthIdx = def.month - 1; // 0-based
                const dayIdx = def.day - 1;
                const yearIdx = years.indexOf(def.year);
                if (monthIdx >= 0) setColIndex(monthCol, middleRepeatIndex + monthIdx);
                if (dayIdx >= 0) setColIndex(dayCol, Math.floor(dayRepeat/2)*baseDayLen + dayIdx);
                if (yearIdx >= 0) setColIndex(yearCol, yearIdx);
            } else {
                const today = new Date();
                setColIndex(monthCol, middleRepeatIndex + today.getMonth());
                setColIndex(dayCol, Math.floor(dayRepeat/2)*baseDayLen + (today.getDate()-1));
                const yi = years.indexOf(today.getFullYear());
                if (yi >= 0) setColIndex(yearCol, yi);
            }

            // mark centered items initially
            [monthCol, dayCol, yearCol].forEach(col => {
                const items = Array.from(col.querySelectorAll('.picker-item'));
                const idx = Math.round(col.scrollTop / (items[0]?.offsetHeight || 1));
                items.forEach((it, i) => it.classList.toggle('centered', i === idx));
            });
        });
    };

    // Enhanced iOS picker initializer with non-duplicate circular month/day
    const initIosPickerV2 = (row, defaultDateStr) => {
        const picker = row.querySelector('.ios-picker');
        if (!picker) return;

        const monthCol = picker.querySelector('.picker-column[data-type="month"]');
        const dayCol = picker.querySelector('.picker-column[data-type="day"]');
        const yearCol = picker.querySelector('.picker-column[data-type="year"]');

        const baseMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const monthsNum = ['01','02','03','04','05','06','07','08','09','10','11','12'];
        const baseDays = Array.from({length:31}, (_,i)=>String(i+1));
        const minDate = new Date();
        minDate.setHours(0,0,0,0);
        const minYear = minDate.getFullYear();
        const minMonth = minDate.getMonth();
        const minDay = minDate.getDate();
        const years = [];
        for (let y=minYear; y<=minYear+50; y++) years.push(y);

        // Helper: build column with values (no duplicates) and enable circular navigation
        const setupLoopingColumn = (col, values, initialIndex, onIndexChange) => {
            col.style.overflowY = 'hidden';
            col.style.position = 'relative';
            const html = values.map(v => `<div class="picker-item" style="position:absolute; left:0; right:0;">${v}</div>`).join('');
            col.innerHTML = html;
            const items = Array.from(col.querySelectorAll('.picker-item'));
            const getItemH = () => items[0]?.offsetHeight || 44;
            const centerOffset = () => (col.clientHeight - getItemH())/2;
            let index = ((initialIndex % values.length) + values.length) % values.length;
            let acc = 0; // drag accumulator

            const render = (animate=true) => {
                const h = getItemH();
                const c = centerOffset();
                const L = values.length;
                const half = Math.floor(L/2);
                items.forEach((el, i) => {
                    let delta = i - index;
                    // wrap to closest presentation slot
                    if (delta > half) delta -= L;
                    if (delta < -half) delta += L;
                    el.style.transition = animate ? 'transform 220ms ease' : 'none';
                    el.style.transform = `translateY(${c + delta * h}px)`;
                    el.classList.toggle('centered', delta === 0);
                });
                onIndexChange(index);
            };

            const step = (dir) => {
                index = (index + dir + values.length) % values.length;
                render(true);
            };

            // Wheel support
            col.addEventListener('wheel', (e) => {
                e.preventDefault();
                step(e.deltaY > 0 ? 1 : -1);
            }, { passive:false });

            // Touch/drag support
            let touching = false, startY = 0;
            const onMove = (y) => {
                const h = getItemH();
                acc += y;
                while (Math.abs(acc) >= h) {
                    step(acc > 0 ? -1 : 1);
                    acc += acc > 0 ? -h : h;
                }
            };
            col.addEventListener('touchstart', (e) => { touching = true; startY = e.touches[0].clientY; acc = 0; }, { passive:true });
            col.addEventListener('touchmove', (e) => { if (!touching) return; onMove(startY - e.touches[0].clientY); startY = e.touches[0].clientY; }, { passive:true });
            col.addEventListener('touchend', () => { touching = false; acc = 0; });
            col.addEventListener('mousedown', (e) => { touching = true; startY = e.clientY; acc = 0; e.preventDefault(); });
            window.addEventListener('mousemove', (e) => { if (!touching) return; onMove(startY - e.clientY); startY = e.clientY; });
            window.addEventListener('mouseup', () => { touching = false; acc = 0; });

            // Initial render
            requestAnimationFrame(() => render(false));

            // API for outside
            return {
                getIndex: () => index,
                setIndex: (i, animate=false) => { index = ((i % values.length)+values.length)%values.length; render(animate); }
            };
        };

        const selectedTextEl = row.querySelector('.selected-date');
        const hiddenInput = row.querySelector('.departure-date-hidden');

        // Parse default date
        let def = null;
        if (defaultDateStr) {
            const p = defaultDateStr.split('-');
            if (p.length===3) def = { year: parseInt(p[0],10), month: parseInt(p[1],10), day: parseInt(p[2],10) };
        }
        const t = new Date();
        let yIndex = years.indexOf(def?.year ?? t.getFullYear());
        if (yIndex < 0) yIndex = Math.max(0, Math.min(years.length-1, years.indexOf(t.getFullYear())));
        let mIndex = (def ? def.month-1 : t.getMonth());
        let dIndex = (def ? def.day-1 : t.getDate()-1);

        // Build month/day as circular, year as normal list
        const monthApi = setupLoopingColumn(monthCol, baseMonths, mIndex, (i)=>{ mIndex = i; clampDay(); updateUi(); });
        const dayApi = setupLoopingColumn(dayCol, baseDays, dIndex, (i)=>{ dIndex = i; updateUi(); });
        yearCol.innerHTML = years.map(y=>`<div class="picker-item">${y}</div>`).join('');

        const getYearItemH = () => yearCol.querySelector('.picker-item')?.offsetHeight || 44;
        const snapYear = () => {
            const h = getYearItemH();
            const idx = Math.round(yearCol.scrollTop / h);
            yIndex = Math.max(0, Math.min(years.length-1, idx));
            yearCol.scrollTo({ top: yIndex * h, behavior: 'smooth' });
            clampDay();
            updateUi();
            // Ensure the centered year visually appears bold/dark
            const yearItems = Array.from(yearCol.querySelectorAll('.picker-item'));
            yearItems.forEach((it, i) => it.classList.toggle('centered', i === yIndex));
        };
        yearCol.addEventListener('scroll', () => {
            if (yearCol._t) clearTimeout(yearCol._t);
            yearCol._t = setTimeout(snapYear, 100);
        });

        const clampDay = () => {
            const max = new Date(years[yIndex], mIndex+1, 0).getDate();
            if (dIndex+1 > max) { dIndex = max-1; dayApi.setIndex(dIndex, false); }
        };

        let _adjusting = false;
        const updateUi = () => {
            if (_adjusting) return; // prevent recursive adjustments
            const ySel = years[yIndex];
            const mSel = mIndex; // 0-based
            const dSel = dIndex + 1;

            // Enforce minimum date: no selections before today
            const candidate = new Date(ySel, mSel, dSel);
            if (candidate < minDate) {
                _adjusting = true;
                if (ySel === minYear) {
                    if (mSel < minMonth) {
                        // Move to current month and day
                        mIndex = minMonth;
                        monthApi.setIndex(mIndex, true);
                        clampDay();
                        if (dIndex + 1 < minDay) {
                            dIndex = minDay - 1;
                            dayApi.setIndex(dIndex, true);
                        }
                    } else if (mSel === minMonth && dSel < minDay) {
                        dIndex = minDay - 1;
                        dayApi.setIndex(dIndex, true);
                    }
                }
                // Year is already >= minYear since list starts at minYear
                _adjusting = false;
            }

            const value = `${years[yIndex]}-${monthsNum[mIndex]}-${String(dIndex+1).padStart(2,'0')}`;
            const display = `${baseMonths[mIndex]} ${String(dIndex+1).padStart(2,'0')}, ${years[yIndex]}`;
            if (selectedTextEl) selectedTextEl.textContent = display;
            if (hiddenInput) hiddenInput.value = value;
        };

        // Initialize positions for year and set UI
        requestAnimationFrame(() => {
            const h = getYearItemH();
            yearCol.scrollTop = Math.max(0, yIndex) * h;
            updateUi();
            // mark centered year item
            const yearItemsInit = Array.from(yearCol.querySelectorAll('.picker-item'));
            yearItemsInit.forEach((it, i) => it.classList.toggle('centered', i === yIndex));
        });
    };

    // Read selected date from iOS picker
    const getIosPickerDate = (row) => {
        const hidden = row.querySelector('.departure-date-hidden');
        if (hidden && hidden.value) return hidden.value;
        const picker = row.querySelector('.ios-picker');
        if (!picker) return null;
        const monthCol = picker.querySelector('.picker-column[data-type="month"]');
        const dayCol = picker.querySelector('.picker-column[data-type="day"]');
        const yearCol = picker.querySelector('.picker-column[data-type="year"]');
        const item = monthCol.querySelector('.picker-item');
        if (!item) return null;
        const itemHeight = item.offsetHeight;
        const monthIdxRaw = Math.round(monthCol.scrollTop / itemHeight);
        const dayIdxRaw = Math.round(dayCol.scrollTop / itemHeight);
        const yearIdx = Math.round(yearCol.scrollTop / itemHeight);

        const baseMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const baseDays = Array.from({length:31}, (_,i)=>String(i+1));

        const monthIdx = ((monthIdxRaw % baseMonths.length) + baseMonths.length) % baseMonths.length; // normalized
        const dayIdx = ((dayIdxRaw % baseDays.length) + baseDays.length) % baseDays.length;

        const monthsNum = ['01','02','03','04','05','06','07','08','09','10','11','12'];
        const currentYear = new Date().getFullYear();
        const minYear = currentYear;
        const years = Array.from({length:51}, (_,i)=>minYear + i);
        const y = years[yearIdx] || years[0];
        const m = monthsNum[monthIdx] || '01';
        const d = String((dayIdx+1)).padStart(2,'0');
        return `${y}-${m}-${d}`;
    };

    // Initialize source dropdown inside the inline form
    const initSourceDropdown = (row) => {
        const input = row.querySelector('.source-input');
        const dropdown = row.querySelector('.source-dropdown');
        const listEl = row.querySelector('.source-options');
        if (!input || !dropdown || !listEl) return;

        const popular = [
            { label: 'New York, USA', code: 'JFK', sub: 'John F. Kennedy International Airport' },
            { label: 'Los Angeles, USA', code: 'LAX', sub: 'Los Angeles International Airport' },
            { label: 'Mumbai, India', code: 'BOM', sub: 'Chhatrapati Shivaji International Airport' },
            { label: 'New Delhi, India', code: 'DEL', sub: 'Indira Gandhi International Airport' },
            { label: 'Bangkok, Thailand', code: 'BKK', sub: 'Suvarnabhumi Airport' },
            { label: 'Bengaluru, India', code: 'BLR', sub: 'Kempegowda International Airport' },
            { label: 'Pune, India', code: 'PNQ', sub: 'Pune Airport' },
            { label: 'San Francisco, USA', code: 'SFO', sub: 'San Francisco International Airport' }
        ];

        const render = (items) => {
            listEl.innerHTML = items.map(it => `
                <li class="source-option px-4 py-3 hover:bg-gray-50 cursor-pointer flex justify-between items-start">
                    <div>
                        <div class="font-medium text-gray-800">${it.label}</div>
                        <div class="text-xs text-gray-500">${it.sub}</div>
                    </div>
                    <div class="text-sm text-gray-600 font-semibold ml-4 flex-shrink-0">${it.code}</div>
                </li>
            `).join('');
        };

        render(popular);

        const open = () => dropdown.classList.remove('hidden');
        const close = () => dropdown.classList.add('hidden');

        input.addEventListener('focus', open);
        input.addEventListener('input', () => {
            const q = input.value.trim().toLowerCase();
            if (!q) { render(popular); return; }
            const filtered = popular.filter(p => p.label.toLowerCase().includes(q) || p.code.toLowerCase().includes(q));
            render(filtered.length ? filtered : popular);
            open();
        });

        // delegate clicks
        listEl.addEventListener('click', (ev) => {
            const li = ev.target.closest('.source-option');
            if (!li) return;
            const code = li.querySelector(':scope > div > .font-medium')?.textContent ? null : null; // noop
            // find code from right side
            const codeEl = li.querySelector('.text-sm');
            const selCode = codeEl ? codeEl.textContent.trim() : null;
            if (selCode) {
                input.value = selCode;
                input.dataset.selectedLabel = li.querySelector('.font-medium')?.textContent || '';
            }
            close();
            input.focus();
        });

        // close when clicking outside
        document.addEventListener('click', (e) => {
            if (!row.contains(e.target)) close();
        });
    };

    // Attach click handlers to quick-reply buttons (if present in static markup)
    const attachQuickReplyListeners = () => {
        const buttons = document.querySelectorAll('.quick-reply-button');
        buttons.forEach(btn => {
            // avoid duplicate handlers
            if (btn._qrHandler) return;
            const handler = () => {
                const label = (btn.dataset.label || btn.textContent || '').trim();
                if (label.toLowerCase().startsWith('find a flight')) {
                    createInlineFlightForm();
                    return;
                }
                if (userPromptInput) {
                    userPromptInput.value = label;
                    userPromptInput.focus();
                }
            };
            btn.addEventListener('click', handler);
            btn._qrHandler = handler;
        });
    };

    try {
        attachQuickReplyListeners();
        document.addEventListener('DOMContentLoaded', attachQuickReplyListeners);
    } catch (e) {
        console.warn('Failed to attach quick reply listeners', e);
    }

});
