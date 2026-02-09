(function() {
    if (window.hasRunHandSosHelper) return;
    window.hasRunHandSosHelper = true;

    const currentUrl = window.location.href.toLowerCase();
    if (!currentUrl.includes('account_daily.asp')) return;

    // --- 1. 데이터 파싱 함수 ---
    function getCardData() {
        const tables = document.querySelectorAll('table');
        let cardList = [];
        let totalSum = 0;
        const parseNum = (str) => parseInt(str?.replace(/[^0-9]/g, '') || '0', 10);

        tables.forEach(table => {
            if (!table.innerText.includes('고객명') || table.innerText.includes('객단가') || table.rows.length < 5) return;
            if (table.querySelectorAll('table').length > 0 && table.querySelector('table').innerText.includes('고객명')) return;

            const rows = table.querySelectorAll('tr');
            let currentPerson = null;

            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells.length < 10) return;

                const name = cells[1]?.innerText.trim();
                const time = cells[2]?.innerText.trim();
                const card = parseNum(cells[6]?.innerText);

                if (name.includes('계') || name.includes('원') || name.includes('소계')) return;
                if (time && !/^\d{2}:\d{2}$/.test(time)) return;

                if (name && name.length > 1) {
                    if (currentPerson && currentPerson.card > 0) {
                        cardList.push(currentPerson);
                        totalSum += currentPerson.card;
                    }
                    currentPerson = { name, time: time || "00:00", card };
                } else if (currentPerson && card > 0) {
                    currentPerson.card += card;
                }
            });
            if (currentPerson && currentPerson.card > 0) {
                cardList.push(currentPerson);
                totalSum += currentPerson.card;
            }
        });
        cardList.sort((a, b) => a.time.localeCompare(b.time));
        return { cardList, totalSum };
    }

    // --- 2. UI 생성 함수 ---
    function initHelper() {
        if (document.getElementById('h-floating-icon')) document.getElementById('h-floating-icon').remove();
        if (document.getElementById('h-main-window')) document.getElementById('h-main-window').remove();

        const style = document.createElement('style');
        style.innerHTML = `
            @import url('https://fonts.googleapis.com/css2?family=Pretendard:wght@400;700&display=swap');
            
            #h-floating-icon, #h-main-window {
                font-family: 'Pretendard', -apple-system, sans-serif;
                z-index: 2147483647;
                position: fixed;
            }

            /* ★ 우측 상단으로 이동 ★ */
            #h-floating-icon {
                right: 30px; top: 30px;
                width: 55px; height: 55px;
                background: linear-gradient(135deg, #6e8efb, #a777e3);
                border-radius: 50%;
                display: flex; align-items: center; justify-content: center;
                box-shadow: 0 8px 20px rgba(110, 142, 251, 0.4);
                cursor: pointer;
                transition: transform 0.2s, box-shadow 0.2s;
            }
            #h-floating-icon:hover { transform: scale(1.1); box-shadow: 0 12px 25px rgba(110, 142, 251, 0.5); }
            #h-floating-icon svg { width: 28px; height: 28px; fill: white; }

            /* ★ 메인 창 우측 상단 배치 ★ */
            #h-main-window {
                right: 30px; top: 30px;
                width: 340px; max-height: 85vh;
                background: #fff; border-radius: 16px;
                box-shadow: 0 20px 50px rgba(0,0,0,0.15);
                display: none; flex-direction: column; overflow: hidden;
                border: 1px solid rgba(0,0,0,0.08);
            }
            
            .h-header {
                padding: 16px 20px; background: #212529; color: #fff;
                display: flex; justify-content: space-between; align-items: center;
            }
            .h-header-title { font-size: 16px; font-weight: 700; }
            .h-close-btn { background: none; border: none; color: #fff; cursor: pointer; font-size: 20px; opacity: 0.7; padding: 0; line-height: 1; }
            .h-close-btn:hover { opacity: 1; }

            .h-summary {
                padding: 12px 20px; background: #f1f3f5; border-bottom: 1px solid #e9ecef;
                display: flex; justify-content: space-between; font-size: 14px; font-weight: 700; color: #495057;
            }
            
            .h-list { flex: 1; overflow-y: auto; padding: 10px; }
            .h-item {
                padding: 12px 15px; border-radius: 10px; margin-bottom: 6px;
                display: flex; justify-content: space-between; align-items: center;
                transition: background 0.2s; cursor: pointer;
            }
            .h-item:hover { background: #f8f9fa; }
            .h-item.done { opacity: 0.25; filter: grayscale(1); text-decoration: line-through; }
            
            .h-time-name { font-size: 14px; color: #212529; font-weight: 500; }
            .h-price { font-size: 15px; font-weight: 700; color: #4c6ef5; font-family: 'Roboto Mono', monospace; }
        `;
        document.head.appendChild(style);

        // 아이콘 생성
        const icon = document.createElement('div');
        icon.id = 'h-floating-icon';
        icon.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/></svg>`;
        document.body.appendChild(icon);

        // 메인 창 생성
        const windowDiv = document.createElement('div');
        windowDiv.id = 'h-main-window';
        document.body.appendChild(windowDiv);

        icon.onclick = () => {
            const { cardList, totalSum } = getCardData();
            renderContent(windowDiv, cardList, totalSum);
            icon.style.display = 'none';
            windowDiv.style.display = 'flex';
        };
    }

    function renderContent(container, data, totalSum) {
        container.innerHTML = `
            <div class="h-header">
                <span class="h-header-title">💳 카드 매출 대조</span>
                <button class="h-close-btn">✕</button>
            </div>
            <div class="h-summary">
                <span>총 ${data.length}건</span>
                <span>합계 ${totalSum.toLocaleString()}원</span>
            </div>
            <div class="h-list">
                ${data.map(item => `
                    <div class="h-item" onclick="this.classList.toggle('done')">
                        <span class="h-time-name">${item.time} ${item.name}</span>
                        <span class="h-price">${item.card.toLocaleString()}</span>
                    </div>
                `).join('')}
                ${data.length === 0 ? '<div style="text-align:center; padding:40px; color:#adb5bd; font-size:13px;">조회된 카드 매출이 없습니다.</div>' : ''}
            </div>
        `;

        container.querySelector('.h-close-btn').onclick = () => {
            container.style.display = 'none';
            document.getElementById('h-floating-icon').style.display = 'flex';
        };
    }

    setTimeout(initHelper, 1000);
})();