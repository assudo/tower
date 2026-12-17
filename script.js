tailwind.config = {
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                sans: ['Outfit', 'sans-serif'],
            },
        }
    }
}
    /**
         * TOWER STACK 3D — Complete Single-File Game Engine
         * Features:
         * - Web Audio API procedural sound synthesis (click, escalating combo notes, game over)
         * - Persistent LocalStorage state (High score, games played, total blocks, max combo, dark mode, sound, theme)
         * - 2.5D Isometric projection with dynamic lighting, slicing physics, and ripple shockwaves
         */

        // ==========================================
        // 1. PERSISTENT USER DATA & SETTINGS MANAGER
        // ==========================================
        const STORAGE_KEY = 'tower_stack_pro_v1';

        const defaultUserData = {
            bestScore: 0,
            gamesPlayed: 0,
            totalBlocks: 0,
            maxCombo: 0,
            soundEnabled: true,
            darkMode: true,
            theme: 'neon'
        };

        let userData = { ...defaultUserData };

        function loadUserData() {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved) {
                    userData = { ...defaultUserData, ...JSON.parse(saved) };
                }
            } catch (e) {
                console.warn('Storage unavailable, using session state.');
            }
            applyThemeAndUI();
        }

        function saveUserData() {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
            } catch (e) {
                console.warn('Unable to persist data.');
            }
            updateStatsUI();
        }

        // ==========================================
        // 2. PROCEDURAL WEB AUDIO SOUND ENGINE
        // ==========================================
        class SoundEngine {
            constructor() {
                this.ctx = null;
            }

            init() {
                if (!this.ctx) {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (AudioCtx) {
                        this.ctx = new AudioCtx();
                    }
                }
                if (this.ctx && this.ctx.state === 'suspended') {
                    this.ctx.resume();
                }
            }

            // Crisp UI Button Click Sound
            playClick() {
                if (!userData.soundEnabled) return;
                this.init();
                if (!this.ctx) return;

                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(620, now);
                osc.frequency.exponentialRampToValueAtTime(280, now + 0.06);

                gain.gain.setValueAtTime(0.18, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.065);
            }

            // Block Placement / Escalating Musical Combo Note
            playStack(comboCount) {
                if (!userData.soundEnabled) return;
                this.init();
                if (!this.ctx) return;

                const now = this.ctx.currentTime;
                // Pentatonic scale frequencies for pleasant ascending combo melody
                const baseNotes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
                const noteIndex = Math.min(comboCount, baseNotes.length - 1);
                const freq = baseNotes[noteIndex];

                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = comboCount > 0 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(freq, now);

                gain.gain.setValueAtTime(0.24, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.26);

                // Add harmonic shimmer on perfect streak
                if (comboCount >= 2) {
                    const shimmer = this.ctx.createOscillator();
                    const sGain = this.ctx.createGain();
                    shimmer.type = 'sine';
                    shimmer.frequency.setValueAtTime(freq * 1.5, now);
                    sGain.gain.setValueAtTime(0.12, now);
                    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
                    shimmer.connect(sGain);
                    sGain.connect(this.ctx.destination);
                    shimmer.start(now);
                    shimmer.stop(now + 0.33);
                }
            }

            // Slice Chop Sound
            playSlice() {
                if (!userData.soundEnabled) return;
                this.init();
                if (!this.ctx) return;

                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(210, now);
                osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);

                gain.gain.setValueAtTime(0.14, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.13);
            }

            // Game Over Descending Tone
            playGameOver() {
                if (!userData.soundEnabled) return;
                this.init();
                if (!this.ctx) return;

                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(320, now);
                osc.frequency.exponentialRampToValueAtTime(85, now + 0.45);

                gain.gain.setValueAtTime(0.25, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.46);
            }
        }

        const audio = new SoundEngine();

        // ==========================================
        // 3. UI & MODAL INTERACTION HANDLERS
        // ==========================================
        const dom = {
            html: document.documentElement,
            canvas: document.getElementById('gameCanvas'),
            hudBestScore: document.getElementById('hudBestScore'),
            comboBadge: document.getElementById('comboBadge'),
            comboText: document.getElementById('comboText'),
            liveScoreContainer: document.getElementById('liveScoreContainer'),
            liveScore: document.getElementById('liveScore'),
            perfectHint: document.getElementById('perfectHint'),
            startOverlay: document.getElementById('startOverlay'),
            startGameBtn: document.getElementById('startGameBtn'),
            gameOverOverlay: document.getElementById('gameOverOverlay'),
            newRecordBadge: document.getElementById('newRecordBadge'),
            finalScore: document.getElementById('finalScore'),
            finalBestScore: document.getElementById('finalBestScore'),
            statGamesPlayed: document.getElementById('statGamesPlayed'),
            statTotalBlocks: document.getElementById('statTotalBlocks'),
            statMaxCombo: document.getElementById('statMaxCombo'),
            restartGameBtn: document.getElementById('restartGameBtn'),
            settingsModal: document.getElementById('settingsModal'),
            openSettingsBtn: document.getElementById('openSettingsBtn'),
            closeSettingsBtn: document.getElementById('closeSettingsBtn'),
            doneSettingsBtn: document.getElementById('doneSettingsBtn'),
            quickSoundBtn: document.getElementById('quickSoundBtn'),
            iconSoundOn: document.getElementById('iconSoundOn'),
            iconSoundOff: document.getElementById('iconSoundOff'),
            toggleSoundSwitch: document.getElementById('toggleSoundSwitch'),
            soundSwitchDot: document.getElementById('soundSwitchDot'),
            toggleDarkSwitch: document.getElementById('toggleDarkSwitch'),
            darkSwitchDot: document.getElementById('darkSwitchDot'),
            themeOptions: document.querySelectorAll('.theme-option'),
            settingsBestVal: document.getElementById('settingsBestVal'),
            settingsBlocksVal: document.getElementById('settingsBlocksVal'),
            initResetBtn: document.getElementById('initResetBtn'),
            resetPromptBox: document.getElementById('resetPromptBox'),
            confirmResetBox: document.getElementById('confirmResetBox'),
            cancelResetBtn: document.getElementById('cancelResetBtn'),
            confirmResetBtn: document.getElementById('confirmResetBtn'),
            toastNotification: document.getElementById('toastNotification'),
            toastMessage: document.getElementById('toastMessage')
        };

        let toastTimer = null;
        function showToast(msg) {
            dom.toastMessage.textContent = msg;
            dom.toastNotification.classList.remove('opacity-0', 'translate-y-4');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => {
                dom.toastNotification.classList.add('opacity-0', 'translate-y-4');
            }, 2200);
        }

        function applyThemeAndUI() {
            // Apply Dark / Light Mode
            if (userData.darkMode) {
                dom.html.classList.add('dark');
                dom.toggleDarkSwitch.classList.replace('bg-slate-300', 'bg-indigo-600');
                dom.toggleDarkSwitch.classList.add('bg-indigo-600');
                dom.darkSwitchDot.classList.add('translate-x-5');
            } else {
                dom.html.classList.remove('dark');
                dom.toggleDarkSwitch.classList.remove('bg-indigo-600');
                dom.toggleDarkSwitch.classList.add('bg-slate-300');
                dom.darkSwitchDot.classList.remove('translate-x-5');
            }

            // Apply Sound Switch & Quick Icon
            if (userData.soundEnabled) {
                dom.iconSoundOn.classList.remove('hidden');
                dom.iconSoundOff.classList.add('hidden');
                dom.toggleSoundSwitch.classList.remove('bg-slate-300');
                dom.toggleSoundSwitch.classList.add('bg-indigo-600');
                dom.soundSwitchDot.classList.add('translate-x-5');
            } else {
                dom.iconSoundOn.classList.add('hidden');
                dom.iconSoundOff.classList.remove('hidden');
                dom.toggleSoundSwitch.classList.remove('bg-indigo-600');
                dom.toggleSoundSwitch.classList.add('bg-slate-300');
                dom.soundSwitchDot.classList.remove('translate-x-5');
            }

            // Highlight Active Color Theme
            dom.themeOptions.forEach(btn => {
                if (btn.dataset.theme === userData.theme) {
                    btn.classList.add('border-indigo-500', 'bg-indigo-500/10');
                    btn.classList.remove('border-transparent');
                } else {
                    btn.classList.remove('border-indigo-500', 'bg-indigo-500/10');
                    btn.classList.add('border-transparent');
                }
            });

            updateStatsUI();
        }

        function updateStatsUI() {
            dom.hudBestScore.textContent = userData.bestScore;
            dom.settingsBestVal.textContent = userData.bestScore;
            dom.settingsBlocksVal.textContent = userData.totalBlocks;
        }

        // Settings Modal Controls
        function openSettings() {
            audio.playClick();
            dom.resetPromptBox.classList.remove('hidden');
            dom.confirmResetBox.classList.add('hidden');
            dom.confirmResetBox.classList.remove('flex');
            dom.settingsModal.classList.remove('hidden');
            dom.settingsModal.classList.add('flex');
        }

        function closeSettings() {
            audio.playClick();
            dom.settingsModal.classList.add('hidden');
            dom.settingsModal.classList.remove('flex');
        }

        dom.openSettingsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openSettings();
        });
        dom.closeSettingsBtn.addEventListener('click', closeSettings);
        dom.doneSettingsBtn.addEventListener('click', closeSettings);

        dom.quickSoundBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userData.soundEnabled = !userData.soundEnabled;
            if (userData.soundEnabled) audio.playClick();
            saveUserData();
            applyThemeAndUI();
            showToast(userData.soundEnabled ? 'Sound Effects ON' : 'Sound Effects OFF');
        });

        dom.toggleSoundSwitch.addEventListener('click', () => {
            userData.soundEnabled = !userData.soundEnabled;
            if (userData.soundEnabled) audio.playClick();
            saveUserData();
            applyThemeAndUI();
        });

        dom.toggleDarkSwitch.addEventListener('click', () => {
            userData.darkMode = !userData.darkMode;
            audio.playClick();
            saveUserData();
            applyThemeAndUI();
        });

        dom.themeOptions.forEach(btn => {
            btn.addEventListener('click', () => {
                userData.theme = btn.dataset.theme;
                audio.playClick();
                saveUserData();
                applyThemeAndUI();
                showToast(`Theme: ${btn.innerText.trim()}`);
            });
        });

        // Custom Inline Reset Flow
        dom.initResetBtn.addEventListener('click', () => {
            audio.playClick();
            dom.resetPromptBox.classList.add('hidden');
            dom.confirmResetBox.classList.remove('hidden');
            dom.confirmResetBox.classList.add('flex');
        });

        dom.cancelResetBtn.addEventListener('click', () => {
            audio.playClick();
            dom.confirmResetBox.classList.add('hidden');
            dom.confirmResetBox.classList.remove('flex');
            dom.resetPromptBox.classList.remove('hidden');
        });

        dom.confirmResetBtn.addEventListener('click', () => {
            const keepDark = userData.darkMode;
            const keepSound = userData.soundEnabled;
            userData = { ...defaultUserData, darkMode: keepDark, soundEnabled: keepSound };
            saveUserData();
            applyThemeAndUI();
            audio.playClick();
            dom.confirmResetBox.classList.add('hidden');
            dom.confirmResetBox.classList.remove('flex');
            dom.resetPromptBox.classList.remove('hidden');
            showToast('All saved progress reset');
        });

        // ==========================================
        // 4. 2.5D ISOMETRIC TOWER STACK ENGINE
        // ==========================================
        const ctx = dom.canvas.getContext('2d');
        let width = 0;
        let height = 0;
        let dpr = 1;

        function resizeCanvas() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            dom.canvas.width = width * dpr;
            dom.canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        // Game State Variables
        const STATE = {
            MENU: 'MENU',
            PLAYING: 'PLAYING',
            GAMEOVER: 'GAMEOVER'
        };

        let gameState = STATE.MENU;
        let stack = [];
        let debris = [];
        let ripples = [];
        let currentBlock = null;
        let score = 0;
        let combo = 0;
        let cameraY = 0;
        let targetCameraY = 0;
        let hueOffset = 0;

        // Isometric Geometry Constants
        const BLOCK_HEIGHT = 26;
        const INITIAL_SIZE = 190;
        const PERFECT_TOLERANCE = 7.5;
        const ISO_ANGLE = 0.52; // Creates crisp 3D diamond perspective

        // Theme Color Generators
        function getBlockColors(index) {
            const step = index * 9 + hueOffset;
            if (userData.theme === 'emerald') {
                const h = 145 + Math.sin(step * 0.04) * 35;
                return {
                    top: `hsl(${h}, 78%, 56%)`,
                    left: `hsl(${h}, 78%, 42%)`,
                    right: `hsl(${h}, 80%, 30%)`
                };
            } else if (userData.theme === 'sunset') {
                const h = 15 + Math.sin(step * 0.05) * 28;
                return {
                    top: `hsl(${h}, 92%, 60%)`,
                    left: `hsl(${h}, 88%, 46%)`,
                    right: `hsl(${h}, 85%, 34%)`
                };
            } else {
                // Prism Neon Default
                const h = (step * 1.4) % 360;
                return {
                    top: `hsl(${h}, 85%, 62%)`,
                    left: `hsl(${h}, 82%, 47%)`,
                    right: `hsl(${h}, 80%, 34%)`
                };
            }
        }

        // Convert 3D Grid Coordinates (x, y, z) to 2D Screen Coordinates
        function isoProject(x, y, z) {
            const centerX = width / 2;
            const baseScreenY = height * 0.68 + cameraY;
            const screenX = centerX + (x - z) * Math.cos(ISO_ANGLE);
            const screenY = baseScreenY - y + (x + z) * Math.sin(ISO_ANGLE) * 0.65;
            return { x: screenX, y: screenY };
        }

        // Draw a 3D Isometric Prism Block
        function drawIsoBlock(block, alpha = 1) {
            ctx.save();
            ctx.globalAlpha = alpha;

            const { x, y, z, w, d, h, colors } = block;

            // 8 corners of the 3D box projected to 2D
            const p000 = isoProject(x, y, z);
            const p100 = isoProject(x + w, y, z);
            const p101 = isoProject(x + w, y, z + d);
            const p001 = isoProject(x, y, z + d);

            const p010 = isoProject(x, y + h, z);
            const p110 = isoProject(x + w, y + h, z);
            const p111 = isoProject(x + w, y + h, z + d);
            const p011 = isoProject(x, y + h, z + d);

            // Top Face
            ctx.beginPath();
            ctx.moveTo(p010.x, p010.y);
            ctx.lineTo(p110.x, p110.y);
            ctx.lineTo(p111.x, p111.y);
            ctx.lineTo(p011.x, p011.y);
            ctx.closePath();
            ctx.fillStyle = colors.top;
            ctx.fill();

            // Subtle glossy highlight border on top face
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1;
            ctx.stroke();

            // Left Face (front-left)
            ctx.beginPath();
            ctx.moveTo(p011.x, p011.y);
            ctx.lineTo(p111.x, p111.y);
            ctx.lineTo(p101.x, p101.y);
            ctx.lineTo(p001.x, p001.y);
            ctx.closePath();
            ctx.fillStyle = colors.left;
            ctx.fill();

            // Right Face (front-right)
            ctx.beginPath();
            ctx.moveTo(p111.x, p111.y);
            ctx.lineTo(p110.x, p110.y);
            ctx.lineTo(p100.x, p100.y);
            ctx.lineTo(p101.x, p101.y);
            ctx.closePath();
            ctx.fillStyle = colors.right;
            ctx.fill();

            ctx.restore();
        }

                // Draw Expanding Shockwave Ripple on Perfect Placement
        function drawRipples() {
            for (let i = ripples.length - 1; i >= 0; i--) {
                const r = ripples[i];
                r.expand += 2.2;
                r.alpha -= 0.032;

                if (r.alpha <= 0) {
                    ripples.splice(i, 1);
                    continue;
                }

                const pad = r.expand;
                const p0 = isoProject(r.x - pad, r.y, r.z - pad);
                const p1 = isoProject(r.x + r.w + pad, r.y, r.z - pad);
                const p2 = isoProject(r.x + r.w + pad, r.y, r.z + r.d + pad);
                const p3 = isoProject(r.x - pad, r.y, r.z + r.d + pad);

                ctx.save();
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.lineTo(p3.x, p3.y);
                ctx.closePath();
                ctx.strokeStyle = userData.darkMode
                    ? `rgba(255, 255, 255, ${r.alpha})`
                    : `rgba(79, 70, 229, ${r.alpha})`;
                ctx.lineWidth = 3;
                ctx.stroke();
                ctx.restore();
            }
        }

        // Initialize or Reset Tower Stack
        function initTower(autoStart = false) {
            stack = [];
            debris = [];
            ripples = [];
            score = 0;
            combo = 0;
            cameraY = 0;
            targetCameraY = 0;
            hueOffset = Math.floor(Math.random() * 360);

            // Responsive initial block size for narrow mobile screens
            const responsiveSize = Math.min(INITIAL_SIZE, width * 0.44);

            // Base Foundation Pedestal (3 stacked base layers for visual richness)
            for (let i = 0; i < 3; i++) {
                stack.push({
                    x: -responsiveSize / 2,
                    y: (i - 2) * BLOCK_HEIGHT,
                    z: -responsiveSize / 2,
                    w: responsiveSize,
                    d: responsiveSize,
                    h: BLOCK_HEIGHT,
                    colors: getBlockColors(i)
                });
            }

            updateComboUI();
            dom.liveScore.textContent = '0';

            if (autoStart) {
                gameState = STATE.PLAYING;
                dom.startOverlay.classList.add('hidden');
                dom.gameOverOverlay.classList.add('hidden');
                dom.gameOverOverlay.classList.remove('flex');
                dom.liveScoreContainer.classList.remove('opacity-0');
                spawnNextBlock();
            }
        }

        function spawnNextBlock() {
            const topBlock = stack[stack.length - 1];
            const levelIndex = stack.length;
            const axis = levelIndex % 2 === 0 ? 'x' : 'z';
            const swingRange = Math.max(topBlock.w, topBlock.d) + 125;
            // Gradual speed progression capped for fairness
            const speed = Math.min(3.4 + score * 0.085, 8.8);

            currentBlock = {
                x: topBlock.x,
                y: topBlock.y + BLOCK_HEIGHT,
                z: topBlock.z,
                w: topBlock.w,
                d: topBlock.d,
                h: BLOCK_HEIGHT,
                colors: getBlockColors(levelIndex),
                axis: axis,
                direction: 1,
                speed: speed,
                limit: swingRange
            };

            // Start from negative edge of swing
            currentBlock[axis] = topBlock[axis] - swingRange;
            targetCameraY = Math.max(0, (stack.length - 3) * BLOCK_HEIGHT);
        }

        function updateComboUI() {
            if (combo >= 2) {
                dom.comboText.textContent = `PERFECT x${combo}`;
                dom.comboBadge.classList.remove('opacity-0', 'scale-75');
                dom.comboBadge.classList.add('opacity-100', 'scale-100');
            } else {
                dom.comboBadge.classList.add('opacity-0', 'scale-75');
                dom.comboBadge.classList.remove('opacity-100', 'scale-100');
            }
        }

        // Core Tap / Place Logic
        function placeBlock() {
            if (gameState !== STATE.PLAYING || !currentBlock) return;

            const topBlock = stack[stack.length - 1];
            const axis = currentBlock.axis;
            const sizeKey = axis === 'x' ? 'w' : 'd';

            const delta = currentBlock[axis] - topBlock[axis];
            const absDelta = Math.abs(delta);

            // Check Complete Miss -> Game Over
            if (absDelta >= topBlock[sizeKey]) {
                // Turn whole block into falling debris
                debris.push({
                    ...currentBlock,
                    vy: 0,
                    vx: axis === 'x' ? Math.sign(delta) * 2.5 : 0,
                    vz: axis === 'z' ? Math.sign(delta) * 2.5 : 0,
                    alpha: 1
                });
                currentBlock = null;
                triggerGameOver();
                return;
            }

            // Check Perfect Alignment!
            if (absDelta <= PERFECT_TOLERANCE) {
                currentBlock[axis] = topBlock[axis];
                combo++;

                // Bonus: After 4 consecutive perfects, slightly grow block width back
                if (combo >= 4) {
                    const maxSize = Math.min(INITIAL_SIZE, width * 0.44);
                    if (currentBlock[sizeKey] < maxSize) {
                        const grow = Math.min(12, maxSize - currentBlock[sizeKey]);
                        currentBlock[sizeKey] += grow;
                        currentBlock[axis] -= grow / 2;
                    }
                }

                // Trigger visual shockwave ripple
                ripples.push({
                    x: currentBlock.x,
                    y: currentBlock.y + BLOCK_HEIGHT,
                    z: currentBlock.z,
                    w: currentBlock.w,
                    d: currentBlock.d,
                    expand: 0,
                    alpha: 0.9
                });

                audio.playStack(combo);
            } else {
                // Slice overhanging piece
                combo = 0;
                const overlap = topBlock[sizeKey] - absDelta;
                const overhangSize = absDelta;

                // Create falling sliced debris piece
                const sliceBlock = {
                    x: currentBlock.x,
                    y: currentBlock.y,
                    z: currentBlock.z,
                    w: currentBlock.w,
                    d: currentBlock.d,
                    h: BLOCK_HEIGHT,
                    colors: currentBlock.colors,
                    vy: 0,
                    vx: axis === 'x' ? Math.sign(delta) * 2.2 : 0,
                    vz: axis === 'z' ? Math.sign(delta) * 2.2 : 0,
                    alpha: 1
                };

                if (delta > 0) {
                    // Overhang on positive side
                    sliceBlock[axis] = topBlock[axis] + overlap;
                    sliceBlock[sizeKey] = overhangSize;
                    currentBlock[sizeKey] = overlap;
                } else {
                    // Overhang on negative side
                    sliceBlock[axis] = currentBlock[axis];
                    sliceBlock[sizeKey] = overhangSize;
                    currentBlock[axis] = topBlock[axis];
                    currentBlock[sizeKey] = overlap;
                }

                debris.push(sliceBlock);
                audio.playSlice();
                audio.playStack(0);
            }

            // Commit block to tower
            stack.push({
                x: currentBlock.x,
                y: currentBlock.y,
                z: currentBlock.z,
                w: currentBlock.w,
                d: currentBlock.d,
                h: BLOCK_HEIGHT,
                colors: currentBlock.colors
            });

            score++;
            dom.liveScore.textContent = score;
            dom.perfectHint.classList.add('opacity-0');
            updateComboUI();

            // Persist incremental block stats
            userData.totalBlocks++;
            if (combo > userData.maxCombo) userData.maxCombo = combo;
            if (score > userData.bestScore) {
                userData.bestScore = score;
                dom.hudBestScore.textContent = userData.bestScore;
            }
            saveUserData();

            spawnNextBlock();
        }

        function triggerGameOver() {
            gameState = STATE.GAMEOVER;
            audio.playGameOver();

            userData.gamesPlayed++;
            const isNewRecord = score > 0 && score >= userData.bestScore;
            if (score > userData.bestScore) {
                userData.bestScore = score;
            }
            saveUserData();

            // Populate Game Over Modal
            dom.finalScore.textContent = score;
            dom.finalBestScore.textContent = userData.bestScore;
            dom.statGamesPlayed.textContent = userData.gamesPlayed;
            dom.statTotalBlocks.textContent = userData.totalBlocks;
            dom.statMaxCombo.textContent = userData.maxCombo;

            if (isNewRecord) {
                dom.newRecordBadge.classList.remove('hidden');
            } else {
                dom.newRecordBadge.classList.add('hidden');
            }

            dom.comboBadge.classList.add('opacity-0');
            dom.liveScoreContainer.classList.add('opacity-0');

            setTimeout(() => {
                dom.gameOverOverlay.classList.remove('hidden');
                dom.gameOverOverlay.classList.add('flex');
            }, 420);
        }

        // ==========================================
        // 5. MAIN ANIMATION & RENDER LOOP
        // ==========================================
        function update() {
            // Smooth camera pan
            cameraY += (targetCameraY - cameraY) * 0.1;

            // Move active sliding block
            if (gameState === STATE.PLAYING && currentBlock) {
                const topBlock = stack[stack.length - 1];
                const axis = currentBlock.axis;
                currentBlock[axis] += currentBlock.speed * currentBlock.direction;

                if (currentBlock[axis] > topBlock[axis] + currentBlock.limit) {
                    currentBlock[axis] = topBlock[axis] + currentBlock.limit;
                    currentBlock.direction = -1;
                } else if (currentBlock[axis] < topBlock[axis] - currentBlock.limit) {
                    currentBlock[axis] = topBlock[axis] - currentBlock.limit;
                    currentBlock.direction = 1;
                }
            }

            // Update falling sliced debris physics
            for (let i = debris.length - 1; i >= 0; i--) {
                const d = debris[i];
                d.vy += 0.65;
                d.y -= d.vy;
                d.x += d.vx;
                d.z += d.vz;
                d.alpha -= 0.022;

                if (d.alpha <= 0) {
                    debris.splice(i, 1);
                }
            }
        }

        function renderBackground() {
            const grad = ctx.createLinearGradient(0, 0, 0, height);
            if (userData.darkMode) {
                grad.addColorStop(0, '#060913');
                grad.addColorStop(0.55, '#0f172a');
                grad.addColorStop(1, '#1e1b4b');
            } else {
                grad.addColorStop(0, '#e0e7ff');
                grad.addColorStop(0.55, '#f8fafc');
                grad.addColorStop(1, '#ede9fe');
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, width, height);

            // Subtle ambient radial glow behind tower
            const glow = ctx.createRadialGradient(width / 2, height * 0.55, 10, width / 2, height * 0.55, width * 0.65);
            if (userData.darkMode) {
                glow.addColorStop(0, 'rgba(99, 102, 241, 0.14)');
                glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
            } else {
                glow.addColorStop(0, 'rgba(99, 102, 241, 0.12)');
                glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
            }
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, width, height);
        }

        function render() {
            renderBackground();

            // Draw only visible portion of stack for consistent 60fps
            const startIdx = Math.max(0, stack.length - 26);
            for (let i = startIdx; i < stack.length; i++) {
                drawIsoBlock(stack[i], 1);
            }

            // Draw active moving block
            if (currentBlock) {
                drawIsoBlock(currentBlock, 1);
            }

            // Draw falling sliced pieces
            for (let i = 0; i < debris.length; i++) {
                drawIsoBlock(debris[i], Math.max(0, debris[i].alpha));
            }

            // Draw perfect placement ripples
            drawRipples();
        }

        function gameLoop() {
            update();
            render();
            requestAnimationFrame(gameLoop);
        }

        // ==========================================
        // 6. INPUT LISTENERS (TOUCH, MOUSE, KEYBOARD)
        // ==========================================
        function handleCanvasAction(e) {
            // Ignore clicks when modals are open
            if (!dom.settingsModal.classList.contains('hidden')) return;
            if (gameState === STATE.PLAYING) {
                if (e && e.cancelable) e.preventDefault();
                placeBlock();
            }
        }

        dom.canvas.addEventListener('pointerdown', handleCanvasAction);

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
                if (!dom.settingsModal.classList.contains('hidden')) return;

                if (gameState === STATE.PLAYING) {
                    e.preventDefault();
                    placeBlock();
                } else if (gameState === STATE.MENU && e.code === 'Space') {
                    e.preventDefault();
                    audio.playClick();
                    initTower(true);
                } else if (gameState === STATE.GAMEOVER && e.code === 'Space') {
                    e.preventDefault();
                    audio.playClick();
                    initTower(true);
                }
            }
        });

        dom.startGameBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            audio.playClick();
            initTower(true);
        });

        dom.restartGameBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            audio.playClick();
            initTower(true);
        });

        // Boot Application on Window Load
        window.onload = function () {
            loadUserData();
            initTower(false);
            gameLoop();
        };
        
        
        
        
        
 // 1. Service Worker Register & Auto-Update Logic
 
if ('serviceWorker' in navigator) {
  let refreshing = false;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.update();
    }).catch((err) => {
      console.log('Service Worker Error:', err);
    });
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
}

// 2. Modern PWA Install Popup Logic
let deferredPrompt = null;
const installBanner = document.getElementById('pwaInstallBanner');
const installBtn = document.getElementById('pwaInstallBtn');
const closeBtn = document.getElementById('pwaCloseBtn');

const isAppInstalled =
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true ||
  localStorage.getItem('pwa_installed') === 'true';

if (!isAppInstalled) {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;

    setTimeout(() => {
      if (installBanner) installBanner.classList.add('show');
    }, 1500);
  });
}

if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      localStorage.setItem('pwa_installed', 'true');
    }
    deferredPrompt = null;
    if (installBanner) installBanner.classList.remove('show');
  });
}

if (closeBtn) {
  closeBtn.addEventListener('click', () => {
    if (installBanner) installBanner.classList.remove('show');
  });
}

window.addEventListener('appinstalled', () => {
  localStorage.setItem('pwa_installed', 'true');
  if (installBanner) installBanner.classList.remove('show');
  deferredPrompt = null;
});
