/* cyberpunk-resume-template — app.js
 *
 * Vanilla-JS controller for the configurable resume template.
 * Loads content from config.json and renders it into index.html.
 * Zero runtime dependencies.
 */

(function () {
  'use strict';

  const CONFIG_URL = 'config.json';
  const SELECTORS = {
    name: '#hero-name',
    role: '#hero-role',
    summary: '#hero-summary',
    location: '#hero-location',
    contacts: '#hero-contacts',
    about: '#about-text',
    experience: '#experience-items',
    skills: '#skills-list',
    projects: '#projects-list',
    contactNote: '#contact-note',
    contactButton: '#contact-button',
    pageTitle: '#page-title',
    footerYear: '#footer-year',
    navToggle: '.nav-toggle',
    navList: '.nav-list',
    navLinks: '.nav-list a',
    header: '#site-header'
  };

  /** Escape HTML to prevent injection from config content. */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /** Render a single experience entry. */
  function renderExperience(item) {
    const bullets = item.bullets
      .map(function (b) { return '<li>' + escapeHtml(b) + '</li>'; })
      .join('');
    return (
      '<article class="experience-item">' +
      '<h3 class="experience-role">' + escapeHtml(item.role) + '</h3>' +
      '<p class="experience-meta"><span class="experience-company">' +
      escapeHtml(item.company) + '</span> <span class="experience-period">• ' +
      escapeHtml(item.period) + '</span> <span class="experience-location">• ' +
      escapeHtml(item.location) + '</span></p>' +
      '<ul class="experience-bullets">' + bullets + '</ul>' +
      '</article>'
    );
  }

  /** Render the full page from config. */
  function render(config) {
    const set = function (sel, html) {
      const el = document.querySelector(sel);
      if (el) el.innerHTML = html;
    };
    const setText = function (sel, text) {
      const el = document.querySelector(sel);
      if (el) el.textContent = text;
    };

    const person = config.person || {};
    const site = config.site || {};

    setText(SELECTORS.pageTitle, site.title || document.title);
    setText(SELECTORS.name, person.name || '');
    setText(SELECTORS.role, person.role || '');
    setText(SELECTORS.summary, person.summary || '');
    setText(SELECTORS.location, person.location || '');
    document.title = site.title || document.title;

    const contactEl = document.querySelector(SELECTORS.contacts);
    if (contactEl && person.links && person.links.length) {
      contactEl.innerHTML = person.links
        .map(function (link) {
          return (
            '<li><a href="' + escapeHtml(link.url) +
            '" target="_blank" rel="noopener noreferrer">' +
            escapeHtml(link.label) + '</a></li>'
          );
        })
        .join('');
    }

    setText(SELECTORS.about, person.summary || '');

    const experienceEl = document.querySelector(SELECTORS.experience);
    if (experienceEl && config.experience) {
      experienceEl.innerHTML = config.experience.map(renderExperience).join('');
    }

    const skillsEl = document.querySelector(SELECTORS.skills);
    if (skillsEl && config.skills && config.skills.length) {
      skillsEl.innerHTML = config.skills
        .map(function (skill) { return '<li class="skill-item">' + escapeHtml(skill) + '</li>'; })
        .join('');
    }

    const projectsEl = document.querySelector(SELECTORS.projects);
    if (projectsEl && config.projects && config.projects.length) {
      projectsEl.innerHTML = config.projects.map(function (project) {
        const links = project.links
          .map(function (l) {
            return (
              '<a href="' + escapeHtml(l.url) +
              '" target="_blank" rel="noopener noreferrer" class="project-link">' +
              escapeHtml(l.label) + '</a>'
            );
          })
          .join(' ');
        return (
          '<article class="project-card">' +
          '<h3 class="project-name">' + escapeHtml(project.name) + '</h3>' +
          '<p class="project-desc">' + escapeHtml(project.desc) + '</p>' +
          '<div class="project-links">' + links + '</div>' +
          '</article>'
        );
      }).join('');
    }

    const contactContent = document.querySelector(SELECTORS.contactNote);
    if (contactContent && config.contact) {
      contactContent.textContent = config.contact.note || '';
    }
    const contactButton = document.querySelector(SELECTORS.contactButton);
    if (contactButton && config.contact) {
      contactButton.textContent = config.contact.label || 'Contact';
      if (person.email) {
        contactButton.href = 'mailto:' + escapeHtml(person.email);
      }
    }

    const yearEl = document.querySelector(SELECTORS.footerYear);
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /** Load config and render. */
  function loadConfig() {
    fetch(CONFIG_URL)
      .then(function (response) {
        if (!response.ok) throw new Error('config.json returned ' + response.status);
        return response.json();
      })
      .then(render)
      .catch(function (error) {
        console.error('[cyberpunk-resume-template] Failed to load config.json:', error);
        const body = document.body;
        const notice = document.createElement('div');
        notice.className = 'config-error';
        notice.setAttribute('role', 'alert');
        notice.textContent = 'Configurable content could not be loaded. Edit config.json and refresh.';
        body.insertBefore(notice, body.firstChild);
      });
  }

  /** Mobile navigation toggle. */
  function initNav() {
    const toggle = document.querySelector(SELECTORS.navToggle);
    const navList = document.querySelector(SELECTORS.navList);
    if (!toggle || !navList) return;

    toggle.addEventListener('click', function () {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      navList.classList.toggle('nav-list--open');
    });

    // Close menu on link click; set aria-current via scrollspy instead.
    navList.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        toggle.setAttribute('aria-expanded', 'false');
        navList.classList.remove('nav-list--open');
      });
    });
  }

  /** Scrollspy: highlight the nav link for the visible section. */
  function initScrollspy() {
    const links = Array.from(document.querySelectorAll(SELECTORS.navLinks));
    if (!links.length) return;

    const options = { root: null, rootMargin: '-30% 0px -65% 0px', threshold: 0 };
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          links.forEach(function (link) {
            const active = link.getAttribute('href') === '#' + id;
            link.setAttribute('aria-current', active ? 'page' : 'false');
          });
        }
      });
    }, options);

    links.forEach(function (link) {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) observer.observe(target);
    });
  }

  /** Sticky header shadow on scroll. */
  function initHeader() {
    const header = document.querySelector(SELECTORS.header);
    if (!header) return;
    window.addEventListener('scroll', function () {
      header.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadConfig();
    initNav();
    initScrollspy();
    initHeader();
  });
})();
