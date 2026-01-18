/**
 * Portfolio - Hybrid Horizontal Scroll & Ambient Gradients
 */
console.log('Script loaded - version 2');

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing...');
    initHybridScroll();
    initThemeToggle();
    initNavHighlight();
    initScrollProgress();
    initNameDistortion();
});

function initHybridScroll() {
    const container = document.getElementById('scrollContainer');
    const panels = Array.from(document.querySelectorAll('.panel'));
    const ambientBg = document.getElementById('ambient-background');
    const verticalScrollHint = document.getElementById('verticalScrollHint');

    // Configuration
    let timeline = [];
    let totalScrollHeight = 0;
    let panelScrollStates = {}; // Track vertical scroll position for each panel
    let lastActiveSegment = null; // Track previous segment to detect transitions

    function calculateDimensions() {
        // Reset
        timeline = [];
        let currentOffset = 0;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        // Initialize scroll states for all panels
        panels.forEach((panel, i) => {
            if (!panelScrollStates[i]) {
                panelScrollStates[i] = 0;
            }
        });

        // Sections that should have forced vertical scrolling
        const verticalScrollSections = ['work', 'education', 'experience', 'contact'];

        panels.forEach((panel, index) => {
            const content = panel.querySelector('.panel-content') || panel.querySelector('.hero-content');
            const panelId = panel.id;

            // Calculate Vertical Overflow
            let verticalScan = 0;

            // Force vertical scrolling for specific sections
            if (verticalScrollSections.includes(panelId)) {
                if (content) {
                    // Calculate actual content height more accurately
                    // Reset any transforms first to get true height
                    const originalTransform = content.style.transform;
                    content.style.transform = 'translateY(0)';
                    content.style.opacity = '1';

                    const contentHeight = content.scrollHeight;
                    const availableHeight = viewportHeight - 200; // Account for padding

                    // Always add vertical scroll for these sections
                    if (contentHeight > availableHeight) {
                        verticalScan = contentHeight - availableHeight + 150; // Buffer for smooth exit
                    } else {
                        // Minimum scroll distance to allow some vertical movement
                        verticalScan = 400;
                    }

                    // Restore transform
                    content.style.transform = originalTransform;

                    console.log(`Section ${panelId}: contentHeight=${contentHeight}, availableHeight=${availableHeight}, verticalScan=${verticalScan}`);
                }
            } else if (content) {
                // Auto-detect overflow for other sections
                const contentHeight = content.scrollHeight;
                const availableHeight = viewportHeight - 200; // Account for padding
                if (contentHeight > availableHeight) {
                    verticalScan = contentHeight - availableHeight + 100;
                }
            }

            // 1. Move Horizontal TO this panel (if not first)
            if (index > 0) {
                const horizontalDist = viewportWidth * 2.5; // Increased distance for slower, more deliberate transitions
                timeline.push({
                    type: 'horizontal',
                    start: currentOffset,
                    end: currentOffset + horizontalDist,
                    fromIndex: index - 1,
                    toIndex: index
                });
                currentOffset += horizontalDist;
            }

            // 2. Vertical Scroll WITHIN this panel (if needed)
            if (verticalScan > 0) {
                timeline.push({
                    type: 'vertical',
                    start: currentOffset,
                    end: currentOffset + verticalScan,
                    panelIndex: index,
                    content: content,
                    maxTranslate: verticalScan
                });
                currentOffset += verticalScan;
            } else {
                // Short pause/rest for panels without overflow
                const rest = index === 0 ? 0 : 400;
                if (rest > 0) {
                    timeline.push({
                        type: 'pause',
                        start: currentOffset,
                        end: currentOffset + rest,
                        panelIndex: index
                    });
                    currentOffset += rest;
                }
            }
        });

        totalScrollHeight = currentOffset;
        document.body.style.height = `${totalScrollHeight + viewportHeight}px`;
    }

    // Initial Calc
    setTimeout(() => {
        calculateDimensions();

        // Initialize all panels - hero visible, others hidden for reveal animation
        panels.forEach((panel, i) => {
            const content = panel.querySelector('.panel-content');
            const heroContent = panel.querySelector('.hero-content');

            if (heroContent) {
                // Hero always visible
                heroContent.style.opacity = '1';
                heroContent.style.transform = 'translateY(0)';
                heroContent.style.filter = 'blur(0)';
            } else if (content) {
                // Other panels start hidden
                content.style.opacity = '0';
                content.style.transform = 'translateY(40px)';
                content.style.filter = 'blur(8px)';
            }
        });

        // Force a reflow
        container.offsetHeight;

        updateScroll(); // Kickoff scroll after dimensions are calculated
    }, 200);
    window.addEventListener('resize', calculateDimensions);

    // Main Scroll Loop
    function updateScroll() {
        const scrollY = window.scrollY;
        const viewportWidth = window.innerWidth;

        // Find Active Segment
        let activeSegment = timeline.find(s => scrollY >= s.start && scrollY <= s.end);

        // Edge Case: Past end
        if (!activeSegment && timeline.length > 0) {
            if (scrollY > timeline[timeline.length - 1].end) {
                activeSegment = timeline[timeline.length - 1]; // sticky at end
            } else if (scrollY < timeline[0].start) {
                // Before start? Should be 0
                container.style.transform = `translateX(0px)`;
                return;
            }
        }

        if (!activeSegment) return;

        // --- 1. Horizontal Transform Logic ---
        if (activeSegment.type === 'horizontal') {
            // Moving from Panel A to Panel B
            const progress = (scrollY - activeSegment.start) / (activeSegment.end - activeSegment.start);
            const startX = -(activeSegment.fromIndex * viewportWidth);
            const endX = -(activeSegment.toIndex * viewportWidth);
            const currentX = startX + (endX - startX) * progress;

            container.style.transform = `translateX(${currentX}px)`;

            // Maintain content positions during horizontal transitions
            // Keep panels at their last scrolled position
            if (panels[activeSegment.fromIndex]) {
                const fromContent = panels[activeSegment.fromIndex].querySelector('.panel-content') ||
                                   panels[activeSegment.fromIndex].querySelector('.hero-content');
                if (fromContent) {
                    const savedScroll = panelScrollStates[activeSegment.fromIndex] || 0;
                    fromContent.style.transform = `translateY(${-savedScroll}px)`;
                }
            }
            if (panels[activeSegment.toIndex]) {
                const toContent = panels[activeSegment.toIndex].querySelector('.panel-content') ||
                                 panels[activeSegment.toIndex].querySelector('.hero-content');
                if (toContent) {
                    // Always start next panel at top (0) when entering
                    toContent.style.transform = 'translateY(0)';
                }
            }

            // Hide vertical scroll hint during horizontal movement
            verticalScrollHint.classList.remove('active');

            // Update Gradient based on proximity
            updateAmbientGradient(progress > 0.5 ? activeSegment.toIndex : activeSegment.fromIndex);

        } else if (activeSegment.type === 'vertical') {
            // Pinned at Panel X
            const pIndex = activeSegment.panelIndex;
            const fixedX = -(pIndex * viewportWidth);
            container.style.transform = `translateX(${fixedX}px)`;

            // Calculate scroll progress within the vertical segment
            const progress = scrollY - activeSegment.start;
            const maxScroll = activeSegment.end - activeSegment.start;
            const scrollProgress = Math.min(Math.max(progress, 0), maxScroll);

            // Save current scroll state for this panel
            panelScrollStates[pIndex] = scrollProgress;

            // Apply smooth vertical scroll to content
            if (activeSegment.content) {
                activeSegment.content.style.transform = `translateY(${-scrollProgress}px)`;
                activeSegment.content.style.opacity = '1';
                activeSegment.content.style.filter = 'blur(0px)';
                activeSegment.content.style.transition = 'transform 0.05s linear';
            }

            // Show vertical scroll hint if not at the end
            if (scrollProgress < maxScroll - 50) {
                verticalScrollHint.classList.add('active');
            } else {
                verticalScrollHint.classList.remove('active');
            }

            updateAmbientGradient(pIndex);

        } else if (activeSegment.type === 'pause') {
            const pIndex = activeSegment.panelIndex;
            const fixedX = -(pIndex * viewportWidth);
            container.style.transform = `translateX(${fixedX}px)`;

            // Keep content at top during pause (no vertical scroll for pause segments)
            if (panels[pIndex]) {
                const content = panels[pIndex].querySelector('.panel-content') ||
                               panels[pIndex].querySelector('.hero-content');
                if (content) {
                    content.style.transform = 'translateY(0)';
                }
            }

            // Hide vertical scroll hint during pause
            verticalScrollHint.classList.remove('active');

            updateAmbientGradient(pIndex);
        }

        // --- 2. Visibility Check ---
        // Naive approach: check distance from center
        // But since we are manually transforming, standard IO works if we rely on browser viewport relative to elements?
        // No, because elements are fixed inside container.
        // We use our calculated index logic.

        // Determine "current" index roughly
        let currentIndex = 0;
        if (activeSegment.type === 'horizontal') {
            currentIndex = (scrollY - activeSegment.start) > (activeSegment.end - activeSegment.start) / 2
                ? activeSegment.toIndex : activeSegment.fromIndex;
        } else {
            currentIndex = activeSegment.panelIndex || activeSegment.toIndex;
        }

        panels.forEach((p, i) => {
            if (i === currentIndex) p.classList.add('in-view');
            else if (Math.abs(i - currentIndex) <= 1) p.classList.add('in-view');
            else p.classList.remove('in-view');
        });

        // Progressive reveal animation based on horizontal scroll progress
        if (activeSegment.type === 'horizontal') {
            const progress = (scrollY - activeSegment.start) / (activeSegment.end - activeSegment.start);

            // Fade out the panel we're leaving
            const fromContent = panels[activeSegment.fromIndex]?.querySelector('.panel-content');
            if (fromContent && activeSegment.fromIndex !== 0) { // Don't fade hero
                const fadeOutProgress = Math.min(progress * 2, 1); // Fade out faster
                fromContent.style.opacity = 1 - fadeOutProgress * 0.7;
                fromContent.style.filter = `blur(${fadeOutProgress * 4}px)`;
            }

            // Fade in the panel we're entering
            const toContent = panels[activeSegment.toIndex]?.querySelector('.panel-content');
            if (toContent) {
                const fadeInProgress = Math.max((progress - 0.3) / 0.7, 0); // Start fading in at 30%
                const easeProgress = fadeInProgress * fadeInProgress * (3 - 2 * fadeInProgress); // Smooth easing
                toContent.style.opacity = easeProgress;
                toContent.style.transform = `translateY(${40 * (1 - easeProgress)}px)`;
                toContent.style.filter = `blur(${8 * (1 - easeProgress)}px)`;
            }
        } else if (activeSegment.type === 'vertical' || activeSegment.type === 'pause') {
            // Ensure current panel is fully visible
            const currentContent = panels[currentIndex]?.querySelector('.panel-content');
            if (currentContent) {
                currentContent.style.opacity = '1';
                currentContent.style.filter = 'blur(0px)';
            }
        }


        // Update last active segment for transition detection
        lastActiveSegment = activeSegment;

        requestAnimationFrame(updateScroll);
    }

    // Gradient Updater
    let currentGradientIndex = -1;
    function updateAmbientGradient(index) {
        if (currentGradientIndex === index) return;
        currentGradientIndex = index;

        // Remove all gradient classes
        ambientBg.className = '';
        // Add new
        ambientBg.classList.add(`gradient-${index}`);
        // Add safeguard if index > 5, cycle or stick
        if (index > 5) ambientBg.classList.add('gradient-5');
    }

    // --- Navigation Links ---
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const targetPanel = document.querySelector(targetId);
            const targetIndex = panels.indexOf(targetPanel);

            if (targetIndex !== -1) {
                // Find start of this panel's section in timeline
                const entry = timeline.find(s =>
                    (s.type === 'vertical' && s.panelIndex === targetIndex) ||
                    (s.type === 'pause' && s.panelIndex === targetIndex) ||
                    (s.type === 'horizontal' && s.toIndex === targetIndex) // End of horizontal move
                );

                // If it's a horizontal move TO it, we want the END of that move
                let scrollT = 0;
                if (entry) {
                    scrollT = entry.type === 'horizontal' ? entry.end : entry.start;
                }

                window.scrollTo({ top: scrollT, behavior: 'smooth' });
            }
        });
    });
}

function initThemeToggle() {
    const themeToggle = document.getElementById('themeToggle');
    const html = document.documentElement;
    const savedTheme = localStorage.getItem('theme') || 'light';
    html.setAttribute('data-theme', savedTheme);

    themeToggle.addEventListener('click', () => {
        const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });
}

function initNavHighlight() {
    // Simplified: rely on background gradient index calculation or similar
    // For now standard scroll spy won't work well due to fixed container
}

function initScrollProgress() {
    const progressBar = document.getElementById('scrollProgress');
    window.addEventListener('scroll', () => {
        const max = document.body.scrollHeight - window.innerHeight;
        const p = (window.scrollY / max) * 100;
        progressBar.style.setProperty('--progress', `${p}%`);
    });
}

function initNameDistortion() {
    const nameElement = document.getElementById('heroName');
    const nameText = nameElement.querySelector('.name-text');
    if (!nameText) return;

    const originalText = 'Nacho';
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*!?';
    let isAnimating = false;

    const scrambleText = () => {
        if (isAnimating) return;
        isAnimating = true;

        let iteration = 0;
        const totalIterations = 20; // How many scramble cycles before revealing
        const revealDelay = 6; // Iterations between each letter reveal

        const interval = setInterval(() => {
            nameText.textContent = originalText
                .split('')
                .map((char, index) => {
                    // Calculate when this letter should be revealed
                    const revealAt = index * revealDelay;

                    if (char === ' ') return ' '; // Keep spaces
                    if (iteration >= revealAt + revealDelay) {
                        return originalText[index]; // Reveal final letter
                    }
                    // Show random character
                    return chars[Math.floor(Math.random() * chars.length)];
                })
                .join('');

            iteration++;

            // Stop when all letters are revealed
            if (iteration >= totalIterations + originalText.length * revealDelay) {
                clearInterval(interval);
                nameText.textContent = originalText + ' '; // Add back the trailing space
                isAnimating = false;
            }
        }, 70); // Speed of scramble (ms per frame)
    };

    // Run on page load - start with random characters
    const randomStart = Array.from({ length: originalText.length }, () =>
        chars[Math.floor(Math.random() * chars.length)]
    ).join('');
    nameText.textContent = randomStart;
    setTimeout(scrambleText, 800);

    // Run on hover
    nameElement.addEventListener('mouseenter', scrambleText);
}
