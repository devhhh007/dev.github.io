// --- 1. SMOOTH SCROLLING (Lenis) ---
const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    direction: 'vertical',
    gestureDirection: 'vertical',
    smooth: true,
    mouseMultiplier: 1,
    smoothTouch: false,
    touchMultiplier: 2,
    infinite: false,
});

function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// Integrate Lenis with GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

// --- 2. CUSTOM CURSOR ---
const cursor = document.getElementById('cursor');
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let cursorX = mouseX;
let cursorY = mouseY;

window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

function updateCursor() {
    cursorX += (mouseX - cursorX) * 0.15;
    cursorY += (mouseY - cursorY) * 0.15;
    cursor.style.transform = `translate(${cursorX}px, ${cursorY}px)`;
    requestAnimationFrame(updateCursor);
}
updateCursor();

// Hover Effects for cursor
document.querySelectorAll('a, .btn, .img-hover-lift').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
});

// --- 3. GSAP ANIMATIONS ---
// Hero Parallax
gsap.to('.hero-content', {
    yPercent: 50,
    opacity: 0,
    ease: 'none',
    scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
    }
});

// Featured Artwork Horizontal Scroll
// We simulate horizontal movement while scrolling down
if(window.innerWidth > 768) {
    gsap.to('.featured-container', {
        xPercent: -30,
        ease: 'none',
        scrollTrigger: {
            trigger: '#featured-artwork',
            start: 'top center',
            end: 'bottom top',
            scrub: 1
        }
    });
}

// Fade up text reveals
gsap.utils.toArray('.reveal-text, .section-header h2, .step').forEach(elem => {
    gsap.from(elem, {
        scrollTrigger: {
            trigger: elem,
            start: 'top 85%',
        },
        y: 50,
        opacity: 0,
        duration: 1,
        ease: 'power3.out'
    });
});

// --- 4. THREE.JS DYNAMIC CANVAS (3D PAINT STROKES) ---
const canvas = document.getElementById('webgl-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); // Optimize performance

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// Hidden 2D Canvas for drawing the strokes/displacement map
const paintCanvas = document.createElement('canvas');
paintCanvas.width = window.innerWidth / 2; // scale down for perf
paintCanvas.height = window.innerHeight / 2;
const ctx = paintCanvas.getContext('2d');
ctx.fillStyle = '#000000';
ctx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);

const paintTexture = new THREE.CanvasTexture(paintCanvas);
paintTexture.minFilter = THREE.LinearFilter;
paintTexture.magFilter = THREE.LinearFilter;

// Shiny Acrylic Material
const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: paintTexture,
    roughness: 0.1, // Shiny
    metalness: 0.2,
    displacementMap: paintTexture,
    displacementScale: 0.5, // 3D depth Pop out
    transparent: true,
    blending: THREE.AdditiveBlending // Gives the rainbow glow
});

// High resolution plane geometry to capture the displacement detail
const geometry = new THREE.PlaneGeometry(2, 2, 256, 256); 
const plane = new THREE.Mesh(geometry, material);
scene.add(plane);

// Lighting is crucial for the 3D stroke effect
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
dirLight.position.set(0.5, 0.5, 1);
scene.add(dirLight);

const pointLight = new THREE.PointLight(0xffffff, 2, 10);
// Point light will follow cursor for extra shininess
scene.add(pointLight);

// Paint logic variables
let pMouseX = window.innerWidth / 2;
let pMouseY = window.innerHeight / 2;
let hue = 0;

window.addEventListener('mousemove', (e) => {
    const rX = e.clientX;
    const rY = e.clientY;
    
    // Move light to cursor (Normalized coords for Orthographic: -1 to 1)
    pointLight.position.x = (rX / window.innerWidth) * 2 - 1;
    pointLight.position.y = -(rY / window.innerHeight) * 2 + 1;

    // Convert to paint canvas coordinates
    const x = (rX / window.innerWidth) * paintCanvas.width;
    const y = (rY / window.innerHeight) * paintCanvas.height;
    
    const vx = rX - pMouseX;
    const vy = rY - pMouseY;
    const speed = Math.sqrt(vx*vx + vy*vy);
    
    hue += speed * 0.2;
    if (hue > 360) hue = 0;

    // Brush dynamics based on speed
    const brushSize = Math.max(10, Math.min(60, speed * 0.5));

    // Draw main stroke
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, brushSize);
    gradient.addColorStop(0, `hsla(${hue}, 100%, 65%, 1)`);
    gradient.addColorStop(1, `hsla(${hue}, 100%, 65%, 0)`);
    
    ctx.beginPath();
    ctx.arc(x, y, brushSize, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Liquid splatters (Physics)
    if (speed > 15) {
        const numSplashes = Math.floor(speed / 10);
        for(let i=0; i < numSplashes; i++) {
            const offsetX = (Math.random() - 0.5) * speed * 2;
            const offsetY = (Math.random() - 0.5) * speed * 2;
            const splashSize = Math.random() * brushSize * 0.4;
            
            const gradSplash = ctx.createRadialGradient(x+offsetX, y+offsetY, 0, x+offsetX, y+offsetY, splashSize);
            gradSplash.addColorStop(0, `hsla(${hue}, 100%, 65%, 0.8)`);
            gradSplash.addColorStop(1, `hsla(${hue}, 100%, 65%, 0)`);
            
            ctx.beginPath();
            ctx.arc(x+offsetX, y+offsetY, splashSize, 0, Math.PI * 2);
            ctx.fillStyle = gradSplash;
            ctx.fill();
        }
    }

    pMouseX = rX;
    pMouseY = rY;
});


function animateWebGL() {
    requestAnimationFrame(animateWebGL);

    // Fade the paint slowly over time (black transparent rectangle)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
    ctx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);
    
    // Update texture
    paintTexture.needsUpdate = true;
    
    // Render scene
    renderer.render(scene, camera);
}
animateWebGL();

// --- 5. UI REPEL EFFECT ---
const repelElements = document.querySelectorAll('.gallery-item, .btn, .featured-image');

function applyRepelEffect() {
    repelElements.forEach(el => {
        const rect = el.getBoundingClientRect();
        const elCenterX = rect.left + rect.width / 2;
        const elCenterY = rect.top + rect.height / 2;
        
        const distX = mouseX - elCenterX;
        const distY = mouseY - elCenterY;
        const distance = Math.sqrt(distX * distX + distY * distY);
        
        const maxDistance = 150; // Effect radius
        
        if (distance < maxDistance) {
            const force = (maxDistance - distance) / maxDistance;
            const moveX = -(distX / distance) * force * 15;
            const moveY = -(distY / distance) * force * 15;
            
            gsap.to(el, { x: moveX, y: moveY, duration: 0.3, ease: 'power2.out' });
        } else {
            if (el._gsap && (el._gsap.x !== 0 || el._gsap.y !== 0)) {
                gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: 'power2.out' });
            }
        }
    });
    requestAnimationFrame(applyRepelEffect);
}
applyRepelEffect();

// Handle Resizing
window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    paintCanvas.width = window.innerWidth / 2;
    paintCanvas.height = window.innerHeight / 2;
});
