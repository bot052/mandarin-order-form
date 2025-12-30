// ===== 설정 =====
const CONFIG = {
    // Google Sheets 웹 앱 URL (배포 후 여기에 붙여넣기)
    googleSheetUrl: 'https://script.google.com/macros/s/AKfycbwSLW1yvTAgdT6QJA4fLUNAnCwBreIUy14h02JjXSoaiqgB6yvBFdqjGqmnqKmq0Ruv/exec',  // 예: 'https://script.google.com/macros/s/ABC...XYZ/exec'

    bankName: '농협은행',
    bankAccount: '284-12-124131',
    bankHolder: '홍길동',
    products: [
        { id: 1, name: '한라봉 3kg', price: 25000 },
        { id: 2, name: '한라봉 5kg', price: 39000 },
        { id: 3, name: '한라봉 10kg', price: 69000 },
        { id: 4, name: '천혜향 3kg', price: 29000 },
        { id: 5, name: '천혜향 5kg', price: 45000 },
    ]
};

const STATUS_MAP = {
    pending: '입금대기',
    paid: '입금완료',
    preparing: '상품준비중',
    shipping: '배송중',
    delivered: '배송완료',
    cancelled: '주문취소'
};

// ===== 초기화 =====
document.addEventListener('DOMContentLoaded', function() {
    initProducts();
    initOrderForm();
    initSearchForm();
    initSmoothScroll();
});

// ===== 상품 목록 초기화 =====
function initProducts() {
    const productsGrid = document.getElementById('productsGrid');
    if (!productsGrid) return;

    productsGrid.innerHTML = CONFIG.products.map(product => `
        <div class="product-card" data-product-id="${product.id}" data-product-price="${product.price}">
            <div class="product-image">🍊</div>
            <div class="product-info">
                <h4 class="product-name">${product.name}</h4>
                <p class="product-price">${product.price.toLocaleString()}원</p>
            </div>
            <div class="product-quantity">
                <button type="button" class="qty-btn minus" onclick="changeQty(${product.id}, -1)">-</button>
                <input type="number" class="qty-input" id="qty-${product.id}" value="0" min="0" max="99" onchange="updateQty(${product.id})">
                <button type="button" class="qty-btn plus" onclick="changeQty(${product.id}, 1)">+</button>
            </div>
        </div>
    `).join('');
}

// ===== 수량 변경 =====
function changeQty(productId, delta) {
    const input = document.getElementById(`qty-${productId}`);
    let value = parseInt(input.value) || 0;
    value = Math.max(0, Math.min(99, value + delta));
    input.value = value;
    updateProductCard(productId, value);
    updateOrderSummary();
}

function updateQty(productId) {
    const input = document.getElementById(`qty-${productId}`);
    let value = parseInt(input.value) || 0;
    value = Math.max(0, Math.min(99, value));
    input.value = value;
    updateProductCard(productId, value);
    updateOrderSummary();
}

function updateProductCard(productId, quantity) {
    const card = document.querySelector(`[data-product-id="${productId}"]`);
    if (card) {
        card.classList.toggle('selected', quantity > 0);
    }
}

// ===== 주문 요약 업데이트 =====
function updateOrderSummary() {
    const summaryItems = document.getElementById('summaryItems');
    const totalPriceEl = document.getElementById('totalPrice');
    if (!summaryItems || !totalPriceEl) return;

    let html = '';
    let totalPrice = 0;

    CONFIG.products.forEach(product => {
        const input = document.getElementById(`qty-${product.id}`);
        const quantity = parseInt(input?.value) || 0;

        if (quantity > 0) {
            const subtotal = product.price * quantity;
            totalPrice += subtotal;
            html += `
                <div class="summary-item">
                    <span>${product.name} x ${quantity}</span>
                    <span>${subtotal.toLocaleString()}원</span>
                </div>
            `;
        }
    });

    summaryItems.innerHTML = html || '<p class="empty-cart">선택된 상품이 없습니다.</p>';
    totalPriceEl.textContent = totalPrice.toLocaleString() + '원';
}

// ===== 주문 폼 초기화 =====
function initOrderForm() {
    const form = document.getElementById('orderForm');
    if (!form) return;

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        submitOrder();
    });
}

// ===== 주문 제출 =====
function submitOrder() {
    // 상품 확인
    const orderItems = getOrderItems();
    if (orderItems.length === 0) {
        alert('상품을 선택해주세요.');
        return;
    }

    // 필수 필드 확인
    const requiredFields = ['senderName', 'senderPhone', 'recipientName', 'recipientPhone', 'postalCode', 'address'];
    for (const fieldId of requiredFields) {
        const input = document.getElementById(fieldId);
        if (!input || !input.value.trim()) {
            alert('필수 항목을 모두 입력해주세요.');
            input?.focus();
            return;
        }
    }

    // 주문 데이터 생성
    const orderNumber = generateOrderNumber();
    const totalPrice = calculateTotalPrice();

    const order = {
        orderNumber: orderNumber,
        createdAt: new Date().toISOString(),
        status: 'pending',
        senderName: document.getElementById('senderName').value,
        senderPhone: document.getElementById('senderPhone').value,
        recipientName: document.getElementById('recipientName').value,
        recipientPhone: document.getElementById('recipientPhone').value,
        postalCode: document.getElementById('postalCode').value,
        address: document.getElementById('address').value,
        addressDetail: document.getElementById('addressDetail').value,
        memo: document.getElementById('memo').value,
        items: orderItems,
        totalPrice: totalPrice
    };

    // localStorage에 저장
    saveOrder(order);

    // 성공 모달 표시
    showSuccessModal(orderNumber, totalPrice);

    // 폼 초기화
    resetForm();
}

// ===== 주문 항목 가져오기 =====
function getOrderItems() {
    const items = [];
    CONFIG.products.forEach(product => {
        const input = document.getElementById(`qty-${product.id}`);
        const quantity = parseInt(input?.value) || 0;
        if (quantity > 0) {
            items.push({
                productId: product.id,
                productName: product.name,
                price: product.price,
                quantity: quantity
            });
        }
    });
    return items;
}

// ===== 총액 계산 =====
function calculateTotalPrice() {
    let total = 0;
    CONFIG.products.forEach(product => {
        const input = document.getElementById(`qty-${product.id}`);
        const quantity = parseInt(input?.value) || 0;
        total += product.price * quantity;
    });
    return total;
}

// ===== 주문번호 생성 =====
function generateOrderNumber() {
    const date = new Date();
    const dateStr = date.getFullYear().toString() +
        (date.getMonth() + 1).toString().padStart(2, '0') +
        date.getDate().toString().padStart(2, '0');
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD-${dateStr}-${randomStr}`;
}

// ===== 주문 저장 (localStorage + Google Sheets) =====
function saveOrder(order) {
    // localStorage에 저장
    const orders = JSON.parse(localStorage.getItem('mandarine_orders') || '[]');
    orders.push(order);
    localStorage.setItem('mandarine_orders', JSON.stringify(orders));

    // Google Sheets에 저장
    saveToGoogleSheets(order);
}

// ===== Google Sheets 저장 =====
function saveToGoogleSheets(order) {
    // URL이 설정되지 않았으면 스킵
    if (!CONFIG.googleSheetUrl) {
        console.log('Google Sheets URL이 설정되지 않았습니다. script.js의 CONFIG.googleSheetUrl을 설정하세요.');
        return;
    }

    // 주문 상품 문자열로 변환
    const itemsStr = order.items.map(item => `${item.productName} x ${item.quantity}`).join(', ');

    // 전송할 데이터
    const sheetData = {
        orderNumber: order.orderNumber,
        createdAt: new Date(order.createdAt).toLocaleString('ko-KR'),
        status: '입금대기',
        senderName: order.senderName,
        senderPhone: order.senderPhone,
        recipientName: order.recipientName,
        recipientPhone: order.recipientPhone,
        postalCode: order.postalCode,
        address: order.address,
        addressDetail: order.addressDetail || '',
        memo: order.memo || '',
        items: itemsStr,
        totalPrice: order.totalPrice
    };

    // Google Sheets로 전송
    fetch(CONFIG.googleSheetUrl, {
        method: 'POST',
        mode: 'no-cors',  // CORS 우회
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(sheetData)
    })
    .then(() => {
        console.log('Google Sheets 저장 요청 완료');
    })
    .catch(error => {
        console.error('Google Sheets 저장 실패:', error);
    });
}

// ===== 주문 검색 =====
function searchOrders(name, phoneLast4) {
    const orders = JSON.parse(localStorage.getItem('mandarine_orders') || '[]');
    return orders.filter(order => {
        const orderPhoneLast4 = order.senderPhone.replace(/\D/g, '').slice(-4);
        return order.senderName === name && orderPhoneLast4 === phoneLast4;
    });
}

// ===== 성공 모달 표시 =====
function showSuccessModal(orderNumber, totalPrice) {
    const modal = document.getElementById('qrModal');
    document.getElementById('modalOrderNumber').textContent = orderNumber;
    document.getElementById('modalTotalPrice').textContent = totalPrice.toLocaleString() + '원';
    document.getElementById('bankName').textContent = CONFIG.bankName;
    document.getElementById('bankAccount').textContent = CONFIG.bankAccount;
    document.getElementById('bankHolder').textContent = CONFIG.bankHolder;

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// ===== 모달 닫기 =====
function closeModal() {
    const modal = document.getElementById('qrModal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// ===== 계좌번호 복사 =====
function copyAccount() {
    const account = CONFIG.bankAccount;

    if (navigator.clipboard) {
        navigator.clipboard.writeText(account).then(() => {
            alert('계좌번호가 복사되었습니다.');
        }).catch(() => {
            fallbackCopy(account);
        });
    } else {
        fallbackCopy(account);
    }
}

function fallbackCopy(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.select();
    try {
        document.execCommand('copy');
        alert('계좌번호가 복사되었습니다.');
    } catch (err) {
        alert('복사에 실패했습니다. 계좌번호: ' + text);
    }
    document.body.removeChild(textArea);
}

// ===== 폼 초기화 =====
function resetForm() {
    document.getElementById('orderForm')?.reset();
    CONFIG.products.forEach(product => {
        const input = document.getElementById(`qty-${product.id}`);
        if (input) input.value = 0;
    });
    document.querySelectorAll('.product-card').forEach(card => {
        card.classList.remove('selected');
    });
    updateOrderSummary();
}

// ===== 주소 검색 (다음 API) - embed 방식 =====
function searchAddress() {
    if (typeof daum === 'undefined' || typeof daum.Postcode === 'undefined') {
        alert('주소 검색 서비스를 불러오는 중입니다. 잠시 후 다시 시도해주세요.');
        return;
    }

    var modal = document.getElementById('addressModal');
    var wrap = document.getElementById('addressSearchWrap');

    // 이전 검색창 제거
    wrap.innerHTML = '';

    // 모달 표시
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    // 주소 검색창 embed
    new daum.Postcode({
        oncomplete: function(data) {
            // 우편번호
            var postalCodeInput = document.getElementById('postalCode');
            var addressInput = document.getElementById('address');
            var addressDetailInput = document.getElementById('addressDetail');

            if (postalCodeInput) {
                postalCodeInput.value = data.zonecode;
            }

            // 주소 (도로명 우선, 없으면 지번)
            var fullAddress = data.roadAddress ? data.roadAddress : data.jibunAddress;

            // 건물명이 있으면 추가
            if (data.buildingName && data.buildingName !== '') {
                fullAddress += ' (' + data.buildingName + ')';
            }

            if (addressInput) {
                addressInput.value = fullAddress;
            }

            // 모달 닫기
            closeAddressModal();

            // 상세주소로 포커스
            if (addressDetailInput) {
                addressDetailInput.focus();
            }
        },
        width: '100%',
        height: '100%'
    }).embed(wrap);
}

// ===== 주소 모달 닫기 =====
function closeAddressModal() {
    var modal = document.getElementById('addressModal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// ===== 검색 폼 초기화 =====
function initSearchForm() {
    const form = document.getElementById('searchForm');
    if (!form) return;

    form.addEventListener('submit', function(e) {
        e.preventDefault();

        const name = document.getElementById('searchName').value.trim();
        const phoneLast4 = document.getElementById('searchPhone').value.trim();

        if (!name || !phoneLast4 || phoneLast4.length !== 4) {
            alert('이름과 연락처 뒤 4자리를 정확히 입력해주세요.');
            return;
        }

        const orders = searchOrders(name, phoneLast4);
        displaySearchResults(orders);
    });
}

// ===== 검색 결과 표시 =====
function displaySearchResults(orders) {
    const resultsDiv = document.getElementById('searchResults');
    resultsDiv.style.display = 'block';

    if (orders.length === 0) {
        resultsDiv.innerHTML = `
            <div class="no-results">
                <div class="no-results-icon">🔍</div>
                <h3>주문 내역이 없습니다</h3>
                <p>입력하신 정보와 일치하는 주문을 찾을 수 없습니다.<br>이름과 연락처를 다시 확인해주세요.</p>
                <a href="index.html#order-form" class="btn btn-primary">주문하러 가기</a>
            </div>
        `;
        return;
    }

    resultsDiv.innerHTML = `
        <h2 class="results-title">주문 내역 (${orders.length}건)</h2>
        <div class="orders-list">
            ${orders.map(order => `
                <div class="order-card">
                    <div class="order-header">
                        <span class="order-num">${order.orderNumber}</span>
                        <span class="order-status status-${order.status}">${STATUS_MAP[order.status]}</span>
                    </div>
                    <div class="order-body">
                        <div class="order-info-row">
                            <span class="label">주문일시</span>
                            <span class="value">${formatDate(order.createdAt)}</span>
                        </div>
                        <div class="order-info-row">
                            <span class="label">받는분</span>
                            <span class="value">${order.recipientName}</span>
                        </div>
                        <div class="order-info-row">
                            <span class="label">주문상품</span>
                            <span class="value">${order.items.map(item => `${item.productName} x ${item.quantity}`).join(', ')}</span>
                        </div>
                        <div class="order-info-row total">
                            <span class="label">결제금액</span>
                            <span class="value">${order.totalPrice.toLocaleString()}원</span>
                        </div>
                    </div>
                    ${order.status === 'pending' ? `
                        <div class="order-footer">
                            <p><strong>입금 계좌 안내</strong></p>
                            <p>${CONFIG.bankName} ${CONFIG.bankAccount}</p>
                            <p>예금주: ${CONFIG.bankHolder}</p>
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        </div>
    `;
}

// ===== 날짜 포맷 =====
function formatDate(isoString) {
    const date = new Date(isoString);
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
}

// ===== 부드러운 스크롤 =====
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const headerHeight = document.querySelector('.header').offsetHeight;
                window.scrollTo({
                    top: target.offsetTop - headerHeight,
                    behavior: 'smooth'
                });
            }
            // 모바일 메뉴 닫기
            document.querySelector('.nav-links')?.classList.remove('active');
        });
    });
}

// ===== 모바일 메뉴 토글 =====
function toggleMenu() {
    document.querySelector('.nav-links')?.classList.toggle('active');
}

// ===== 모달 외부 클릭 닫기 =====
document.addEventListener('click', function(e) {
    if (e.target.id === 'qrModal') {
        closeModal();
    }
});

// ===== ESC 키로 모달 닫기 =====
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeModal();
    }
});
