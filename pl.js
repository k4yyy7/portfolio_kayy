// let menuIcon = document.querySelector('#menu-icon');
// let navbar = document.querySelector('.navbar');

// menuIcon.onclick = () => {
//     menuIcon.classList.toggle('bx-x')
//     navbar.classList.toggle('active');
// }
// Menu toggle
let iconMenu = document.querySelector('#menu-icon');
let linkNav = document.querySelector('.link-nav-hp');
let isClik = false;

// This script is shared by pages that have no navbar (e.g. projects.html),
// so every element it touches has to be optional.
if (iconMenu && linkNav) {
    iconMenu.addEventListener('click', function () {
        if (isClik) {
            linkNav.style.left = '0%';
            isClik = false;
        } else {
            linkNav.style.left = '-80%';
            isClik = true;
        }
    });
}

document.addEventListener("DOMContentLoaded", function () {
    // ✨ Typing effect
    const typingElement = document.querySelector('.typing');
    const text = "Web Developer";
    let index = 0;

    function typeText() {
        if (!typingElement) return;
        if (index < text.length) {
            typingElement.innerHTML += text[index++];
            setTimeout(typeText, 100);
        } else {
            setTimeout(deleteText, 1000);
        }
    }

    function deleteText() {
        if (!typingElement) return;
        if (index > 0) {
            typingElement.innerHTML = typingElement.innerHTML.slice(0, -1);
            index--;
            setTimeout(deleteText, 100);
        } else {
            setTimeout(typeText, 1000);
        }
    }

    typeText();

    // ✨ Reveal on load
    document.querySelector('.home')?.classList.add('show');
    // document.querySelector('.resume')?.classList.add('show');

    // ✨ Scroll reveal logic
    const revealOnScroll = (selector) => {
        const element = document.querySelector(selector);
        if (!element) return;

        // Special handling for .projects: reveal each .project-card with staggered delay using JS only
        if (selector === '.projects') {
            const cards = element.querySelectorAll('.project-card');
            // Make sure all cards start hidden (no .show)
            cards.forEach(card => card.classList.remove('show'));

            const revealCards = () => {
                element.classList.add('show');
                cards.forEach((card, i) => {
                    setTimeout(() => {
                        card.classList.add('show');
                    }, i * 150);
                });
            };

            const observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        revealCards();
                        observer.unobserve(element);
                    }
                });
            }, { threshold: 0.3 });
            observer.observe(element);

            // Fallback for mobile: still use staggered effect
            if (window.innerWidth <= 768) {
                setTimeout(revealCards, 300);
            }
            return;
        }

        // Default: reveal section as a whole
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    element.classList.add('show');
                    observer.unobserve(element);
                }
            });
        }, { threshold: 0.3 });
        observer.observe(element);
        if (window.innerWidth <= 768) {
            element.classList.add('show');
        }
    };

    // ✨ Apply scroll reveal to all sections (except .home and .resume already show)
    revealOnScroll('.about');
    revealOnScroll('.skills');
    revealOnScroll('.resume');
    revealOnScroll('.services');
    revealOnScroll('.projects');
    revealOnScroll('.contact');
    revealOnScroll('.footer');
});
function openModal(githubUrl = null, youtubeUrl = null) {
    const modal = document.getElementById('projectModal');
    const githubLink = document.getElementById('githubLink');
    const youtubeLink = document.getElementById('youtubeLink');
  
    // Atur visibility & href untuk GitHub
    if (githubUrl) {
      githubLink.href = githubUrl;
      githubLink.style.display = 'inline-block';
    } else {
      githubLink.style.display = 'none';
    }
  
    // Atur visibility & href untuk YouTube
    if (youtubeUrl) {
      youtubeLink.href = youtubeUrl;
      youtubeLink.style.display = 'inline-block';
    } else {
      youtubeLink.style.display = 'none';
    }
  
    // Tampilkan modal
    modal.classList.add('active');
  }
  
  // ✅ Fungsi close modal
  document.addEventListener('DOMContentLoaded', function () {
    const modal = document.getElementById('projectModal');
    const closeModalBtn = document.querySelector('.close-btn');
  
    // Klik tombol X
    closeModalBtn?.addEventListener('click', () => {
      modal.classList.remove('active');
    });
  
    // Klik di luar modal-content
    window.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
      }
    });
  });
  