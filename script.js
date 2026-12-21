
/* =========================================
   1. INTRO LOADING ANIMATION
========================================= */

const introScreen = document.getElementById("introScreen");
const introCanvas = document.getElementById("introCanvas");
const introCtx = introCanvas ? introCanvas.getContext("2d") : null;

let introParticles = [];

function setupIntroCanvas() {
    if (!introCanvas || !introCtx) return;

    introCanvas.width = window.innerWidth;
    introCanvas.height = window.innerHeight;

    introParticles = Array.from({ length: 90 }, () => ({
        x: Math.random() * introCanvas.width,
        y: Math.random() * introCanvas.height,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        size: Math.random() * 2 + 0.5
    }));
}

function drawIntro() {
    if (!introScreen || !introCanvas || !introCtx) return;

    if (introScreen.classList.contains("intro-hide")) return;

    introCtx.clearRect(0, 0, introCanvas.width, introCanvas.height);

    introParticles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > introCanvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > introCanvas.height) p.vy *= -1;

        introCtx.beginPath();
        introCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

        introCtx.fillStyle = "#ff526f";
        introCtx.shadowBlur = 12;
        introCtx.shadowColor = "#ff1744";
        introCtx.fill();
        introCtx.shadowBlur = 0;

        for (let j = i + 1; j < introParticles.length; j++) {
            const q = introParticles[j];

            const distance = Math.hypot(p.x - q.x, p.y - q.y);

            if (distance < 100) {
                introCtx.beginPath();
                introCtx.moveTo(p.x, p.y);
                introCtx.lineTo(q.x, q.y);

                introCtx.strokeStyle =
                    `rgba(255,50,90,${0.15 * (1 - distance / 100)})`;

                introCtx.stroke();
            }
        }
    });

    requestAnimationFrame(drawIntro);
}

function startIntro() {
    if (!introScreen) return;

    const progress = document.getElementById("introProgress");
    const percentage = document.getElementById("introPercent");
    const status = document.getElementById("introStatus");

    if (!progress || !percentage || !status) {
        introScreen.classList.add("intro-hide");
        return;
    }

    const duration = 4000;
    const start = performance.now();

    function update(now) {
        const value = Math.min((now - start) / duration * 100, 100);

        progress.style.width = value + "%";
        percentage.textContent = Math.floor(value) + "%";

        if (value < 35) {
            status.textContent = "INITIALIZING EXPERIENCE";
        } else if (value < 70) {
            status.textContent = "LOADING CREATIVE ELEMENTS";
        } else if (value < 100) {
            status.textContent = "PREPARING PORTFOLIO";
        } else {
            status.textContent = "WELCOME";
        }

        if (value < 100) {
            requestAnimationFrame(update);
        } else {
            setTimeout(() => {
                introScreen.classList.add("intro-hide");
            }, 400);
        }
    }

    requestAnimationFrame(update);
}

if (introCanvas && introCtx) {
    setupIntroCanvas();
    drawIntro();
}

window.addEventListener("resize", setupIntroCanvas);
window.addEventListener("load", startIntro);


/* =========================================
   2. LIVE BACKGROUND PARTICLE NETWORK
========================================= */

const backgroundCanvas = document.getElementById("backgroundCanvas");
const bgCtx = backgroundCanvas ? backgroundCanvas.getContext("2d") : null;

let particles = [];

let mouse = {
    x: null,
    y: null
};

function resizeBackground() {
    if (!backgroundCanvas || !bgCtx) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    backgroundCanvas.width = window.innerWidth * ratio;
    backgroundCanvas.height = window.innerHeight * ratio;

    backgroundCanvas.style.width = window.innerWidth + "px";
    backgroundCanvas.style.height = window.innerHeight + "px";

    bgCtx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const particleCount = Math.min(
        120,
        Math.floor((window.innerWidth * window.innerHeight) / 9000)
    );

    particles = [];

    for (let i = 0; i < particleCount; i++) {
        particles.push({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            radius: Math.random() * 2 + 0.7,
            phase: Math.random() * Math.PI * 2
        });
    }
}

window.addEventListener("resize", resizeBackground);

window.addEventListener("mousemove", (event) => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
});

window.addEventListener("mouseout", () => {
    mouse.x = null;
    mouse.y = null;
});

function animateBackground() {
    if (!backgroundCanvas || !bgCtx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    bgCtx.clearRect(0, 0, width, height);

    const isLight = document.body.classList.contains("light-theme");

    const particleColor = isLight ? "95,30,90" : "255,75,115";
    const lineColor = isLight ? "115,45,100" : "255,75,115";

    particles.forEach((p, i) => {
        p.phase += 0.015;

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        if (mouse.x !== null && mouse.y !== null) {
            const dx = p.x - mouse.x;
            const dy = p.y - mouse.y;

            const distance = Math.hypot(dx, dy);

            if (distance < 150 && distance > 0) {
                const force = (150 - distance) / 150;

                p.x += (dx / distance) * force * 1.5;
                p.y += (dy / distance) * force * 1.5;
            }
        }

        const pulse = Math.sin(p.phase) * 0.7;

        bgCtx.beginPath();

        bgCtx.arc(
            p.x,
            p.y,
            p.radius + pulse * 0.3,
            0,
            Math.PI * 2
        );

        bgCtx.fillStyle = `rgba(${particleColor},0.75)`;
        bgCtx.shadowBlur = 12;
        bgCtx.shadowColor = `rgba(${particleColor},0.8)`;
        bgCtx.fill();
        bgCtx.shadowBlur = 0;

        for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];

            const distance = Math.hypot(p.x - q.x, p.y - q.y);

            if (distance < 145) {
                bgCtx.beginPath();
                bgCtx.moveTo(p.x, p.y);
                bgCtx.lineTo(q.x, q.y);

                bgCtx.strokeStyle =
                    `rgba(${lineColor},${0.16 * (1 - distance / 145)})`;

                bgCtx.lineWidth = 0.7;
                bgCtx.stroke();
            }
        }
    });

    requestAnimationFrame(animateBackground);
}

if (backgroundCanvas && bgCtx) {
    resizeBackground();
    animateBackground();
}


/* =========================================
   3. DARK MODE / LIGHT MODE
========================================= */

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

function setTheme(theme) {
    document.body.classList.toggle("light-theme", theme === "light");

    if (themeIcon && themeToggle) {
        if (theme === "light") {
            themeIcon.className = "fa-solid fa-sun";
            themeToggle.setAttribute("aria-label", "Switch to dark mode");
        } else {
            themeIcon.className = "fa-solid fa-moon";
            themeToggle.setAttribute("aria-label", "Switch to light mode");
        }
    }

    localStorage.setItem("portfolioTheme", theme);
}

const savedTheme = localStorage.getItem("portfolioTheme") || "dark";

setTheme(savedTheme);

if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        const nextTheme = document.body.classList.contains("light-theme")
            ? "dark"
            : "light";

        setTheme(nextTheme);
    });
}


/* =========================================
   4. MOBILE NAVIGATION
========================================= */

const menuBtn = document.getElementById("menuBtn");
const navbar = document.getElementById("navbar");

if (menuBtn && navbar) {
    menuBtn.addEventListener("click", () => {
        navbar.classList.toggle("show");

        const icon = menuBtn.querySelector("i");

        if (icon) {
            icon.classList.toggle("fa-bars");
            icon.classList.toggle("fa-xmark");
        }
    });
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        if (navbar) {
            navbar.classList.remove("show");
        }

        if (menuBtn) {
            const icon = menuBtn.querySelector("i");

            if (icon) {
                icon.classList.remove("fa-xmark");
                icon.classList.add("fa-bars");
            }
        }
    });
});


/* =========================================
   5. ACTIVE NAVBAR LINK
========================================= */

const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".nav-link");

function updateActiveNav() {
    let current = "home";

    sections.forEach(section => {
        if (window.scrollY >= section.offsetTop - 180) {
            current = section.id;
        }
    });

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === "#" + current
        );
    });
}

window.addEventListener("scroll", updateActiveNav);

updateActiveNav();


/* =========================================
   6. TYPING EFFECT
========================================= */

const typingText = document.getElementById("typingText");

const roles = [
    "Full Stack Developer",
    "Frontend Developer",
    "React Developer",
    "Creative Developer"
];

let roleIndex = 0;
let charIndex = 0;
let deleting = false;

function typeEffect() {
    if (!typingText) return;

    const current = roles[roleIndex];

    if (!deleting) {
        typingText.textContent = current.substring(0, charIndex + 1);
        charIndex++;

        if (charIndex === current.length) {
            deleting = true;
            setTimeout(typeEffect, 1200);
            return;
        }
    } else {
        typingText.textContent = current.substring(0, charIndex - 1);
        charIndex--;

        if (charIndex === 0) {
            deleting = false;
            roleIndex = (roleIndex + 1) % roles.length;
        }
    }

    setTimeout(typeEffect, deleting ? 45 : 85);
}

if (typingText) {
    typeEffect();
}


/* =========================================
   7. SCROLL REVEAL
========================================= */

if ("IntersectionObserver" in window) {

    const observer = new IntersectionObserver((entries, observer) => {

        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });

    }, {
        threshold: 0.12
    });

    document.querySelectorAll(".reveal").forEach(element => {
        observer.observe(element);
    });

} else {
    document.querySelectorAll(".reveal").forEach(element => {
        element.classList.add("visible");
    });
}


/* =========================================
   8. 3D CARD TILT
========================================= */

if (window.matchMedia("(pointer: fine)").matches) {

    document.querySelectorAll(
        ".skill-card, .service-card, .project-card, .education-card"
    ).forEach(card => {

        card.addEventListener("mousemove", event => {

            const rect = card.getBoundingClientRect();

            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            const rotateX = (rect.height / 2 - y) / 25;
            const rotateY = (x - rect.width / 2) / 25;

            card.style.transform =
                `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;

        });

        card.addEventListener("mouseleave", () => {
            card.style.transform = "";
        });

    });
}


/* =========================================
   9. PYTHON BACKEND CONTACT FORM
========================================= */

const contactForm = document.getElementById("contactForm");
const API_URL = "https://portfolio-6w8g.onrender.com/api/contact";

if (contactForm) {

    contactForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const sendBtn = document.getElementById("sendBtn");
        const formMessage = document.getElementById("formMessage");

        const nameInput = document.getElementById("contactName");
        const emailInput = document.getElementById("contactEmail");
        const subjectInput = document.getElementById("contactSubject");
        const messageInput = document.getElementById("contactMessage");

        const formData = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            subject: subjectInput.value.trim(),
            message: messageInput.value.trim()
        };

        if (
            !formData.name ||
            !formData.email ||
            !formData.subject ||
            !formData.message
        ) {
            formMessage.textContent = "All fields are required.";
            formMessage.style.color = "red";
            return;
        }

        sendBtn.disabled = true;
        sendBtn.textContent = "Sending...";
        formMessage.textContent = "";

        try {

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (response.ok && result.success) {

                formMessage.textContent =
                    result.message || "Message sent successfully!";

                formMessage.style.color = "green";

                contactForm.reset();

            } else {

                formMessage.textContent =
                    result.message || "Something went wrong.";

                formMessage.style.color = "red";

            }

        } catch (error) {

            console.error("Contact Form Error:", error);

            formMessage.textContent =
                "Unable to connect to the backend server.";

            formMessage.style.color = "red";

        } finally {

            sendBtn.disabled = false;

            sendBtn.innerHTML =
                'Send Message <i class="fas fa-paper-plane"></i>';

        }

    });

}
