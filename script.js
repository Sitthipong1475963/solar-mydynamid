// --- ส่วนที่ 1: ฐานข้อมูล (Internal Database) ---
const CONFIG = {
    unitPrice: 4.5,       // ค่าไฟต่อหน่วย
    systemLoss: 0.85,     // ประสิทธิภาพระบบ (loss 15%)
    daysInMonth: 30
};

// ฐานข้อมูลสินค้า (Market Packages)
const PACKAGES = [
    { name: "Size S (3 kW)", size: 3, price: 109000, phase: 1 },
    { name: "Size M (5 kW)", size: 5, price: 159000, phase: 1 }, // รุ่นยอดฮิต
    { name: "Size L (10 kW)", size: 10, price: 269000, phase: 3 },
    { name: "Size XL (15 kW)", size: 15, price: 389000, phase: 3 }
];

// --- ส่วนที่ 2: ฟังก์ชันหลัก (Main Algorithm) ---
function calculateSolar() {
    // 1. ดึงค่าจากหน้าเว็บ (Get Input)
    let bill = parseFloat(document.getElementById('bill').value);
    let lifestyleFactor = parseFloat(document.getElementById('lifestyle').value);
    let roofEff = parseFloat(document.getElementById('roof').value);
    let userBudget = parseFloat(document.getElementById('budget').value);
    
    // ✅ เพิ่มบรรทัดนี้ครับ! (ดึงค่าแดดจากจังหวัด) ถ้าไม่มีบรรทัดนี้ โปรแกรมจะ error
    let sunHours = parseFloat(document.getElementById('province').value);

    // ตรวจสอบว่ากรอกครบไหม
    if (isNaN(bill) || isNaN(userBudget)) {
        alert("กรุณากรอก 'ค่าไฟ' และ 'งบประมาณ' ให้ครบถ้วนครับ");
        return;
    }
    
    // 2. เริ่มคำนวณ (Processing)
    
    // Step 1: แปลงเงินค่าไฟ เป็นจำนวนหน่วย (Total Units)
    let totalUnits = bill / CONFIG.unitPrice;

    // Step 2: หาปริมาณไฟที่ใช้ตอนกลางวัน (Day Usage)
    let dayUsage = totalUnits * lifestyleFactor;

    // Step 3: คำนวณขนาดระบบที่ต้องใช้จริง (Required KW)
    // ใช้ตัวแปร sunHours ที่รับมาจากจังหวัด
    let requiredKW = dayUsage / (CONFIG.daysInMonth * sunHours * roofEff * CONFIG.systemLoss);

    // Step 4: เลือกสินค้าที่เหมาะสม (Snap to Grid)
    let selectedPkg = PACKAGES.find(pkg => pkg.size >= requiredKW);

    // ถ้าเกิน 15kW ให้เลือกตัวท็อปสุด
    if (!selectedPkg) {
        selectedPkg = PACKAGES[PACKAGES.length - 1];
    }

    // Step 5: คำนวณความคุ้มค่า (Financial)
    // ใช้ตัวแปร sunHours ในการคำนวณเงินที่ประหยัดได้
    let monthlySaving = selectedPkg.size * sunHours * CONFIG.daysInMonth * CONFIG.unitPrice;
    let roiYears = selectedPkg.price / (monthlySaving * 12);

    // Step 6: ตรวจสอบงบประมาณ
    let isBudgetEnough = userBudget >= selectedPkg.price;
    let moneyShort = selectedPkg.price - userBudget;


    // --- ส่วนที่ 3: แสดงผลลัพธ์ (Render UI) ---
    
    const resultSection = document.getElementById('resultDashboard');
    resultSection.style.display = 'block';
    resultSection.classList.add('show');

    // 3.1 แสดงข้อมูลสินค้า
    document.getElementById('showPackageName').innerText = selectedPkg.name;
    let panelCount = Math.ceil((selectedPkg.size * 1000) / 550);
    document.getElementById('showHardware').innerText = `ใช้แผงโซลาร์ ${panelCount} แผง | Inverter ${selectedPkg.size}kW`;

    // 3.2 แสดงข้อมูลการเงิน
    document.getElementById('showPrice').innerText = "฿" + selectedPkg.price.toLocaleString();
    document.getElementById('showSaving').innerText = "฿" + Math.round(monthlySaving).toLocaleString();
    document.getElementById('showROI').innerText = roiYears.toFixed(1) + " ปี";

    // 3.3 แจ้งเตือนงบประมาณ
    let budgetAlert = document.getElementById('budgetAlert');
    if (!isBudgetEnough) {
        budgetAlert.style.display = 'block';
        document.getElementById('moneyShort').innerText = moneyShort.toLocaleString();
    } else {
        budgetAlert.style.display = 'none';
    }

    // 3.4 แจ้งเตือนไฟ 3 เฟส
    let techAlert = document.getElementById('techAlert');
    if (selectedPkg.phase === 3) {
        techAlert.style.display = 'block';
    } else {
        techAlert.style.display = 'none';
    }
    
    // 3.5 วาดกราฟ ROI
    renderChart(selectedPkg.price, monthlySaving);

    // เลื่อนหน้าจอ
    document.getElementById('resultDashboard').scrollIntoView({ behavior: 'smooth' });
}

// --- ส่วนที่ 4: สร้างกราฟ (Chart Logic) ---
let myChart = null;

function renderChart(initialCost, monthlySaving) {
    const ctx = document.getElementById('roiChart').getContext('2d');
    
    if (myChart) {
        myChart.destroy();
    }

    // สร้างข้อมูล 20 ปี
    const years = Array.from({length: 21}, (_, i) => i);
    
    // เส้นที่ 1: ไม่ติดโซลาร์ (จ่ายค่าไฟทิ้ง)
    let cumulativeBill = [0];
    let currentYearBill = (monthlySaving / 0.6) * 12; 
    
    for (let i = 1; i <= 20; i++) {
        let prev = cumulativeBill[i-1];
        cumulativeBill.push(prev + currentYearBill);
        currentYearBill *= 1.03; // Inflation 3%
    }

    // เส้นที่ 2: ติดโซลาร์ (ประหยัดสะสม)
    let cumulativeSaving = [-initialCost]; 
    
    for (let i = 1; i <= 20; i++) {
        let prev = cumulativeSaving[i-1];
        let yearlySaving = (monthlySaving * 12) * Math.pow(1.03, i-1);
        cumulativeSaving.push(prev + yearlySaving);
    }

    // วาดกราฟ
    myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: years.map(y => `ปีที่ ${y}`),
            datasets: [
                {
                    label: '💰 เงินสะสม (ถ้าติด Solar)',
                    data: cumulativeSaving,
                    borderColor: '#2e7d32',
                    backgroundColor: 'rgba(46, 125, 50, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true
                },
                {
                    label: '💸 ค่าไฟสะสมที่ต้องจ่าย (ถ้าไม่ติด)',
                    data: cumulativeBill.map(v => -v),
                    borderColor: '#c62828',
                    borderDash: [5, 5],
                    borderWidth: 2,
                    hidden: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'top' },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) { label += ': '; }
                            if (context.parsed.y !== null) {
                                label += new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(context.parsed.y);
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    title: { display: true, text: 'กำไร/ขาดทุน สะสม (บาท)' },
                    grid: { color: '#eee' }
                },
                x: { grid: { display: false } }
            }
        }
    });
}