---
permalink: /
title: "Chanhee Lee"
hide_title: true
page_class: home-page
author_profile: false
redirect_from:
  - /about/
  - /about.html
---

<section class="portfolio-intro" aria-labelledby="profile-name">
  <div class="portfolio-intro__text">
    <h1 id="profile-name">Chanhee Lee</h1>
    <p class="portfolio-bio">I’m an undergraduate student interested in video understanding, particularly <strong>video summarization</strong>. Moreover, my current research in generative modeling focuses on <strong>world action models</strong> (WAM) based on video generation.</p>
    <section class="portfolio-interests" aria-labelledby="research-interests">
      <h2 id="research-interests">Research Interest</h2>
      <ul role="list">
        <li><i class="fa-solid fa-film" aria-hidden="true"></i> Video Summarization</li>
        <li><i class="fa-solid fa-diagram-project" aria-hidden="true"></i> World Action Model</li>
      </ul>
    </section>
    <div class="portfolio-links portfolio-contact">
      <a class="portfolio-contact__cv" href="/files/cv.pdf"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> View CV</a>
      <a href="mailto:{{ site.author.email }}"><i class="fa-solid fa-envelope" aria-hidden="true"></i> Email</a>
      <a href="https://github.com/{{ site.author.github }}"><i class="fa-brands fa-github" aria-hidden="true"></i> GitHub</a>
    </div>
  </div>
  <div class="portfolio-portrait">
    <img src="/images/portfolio-portrait.webp" alt="Chanhee Lee" width="900" height="900" fetchpriority="high">
  </div>
</section>

<section class="portfolio-section portfolio-projects" aria-labelledby="projects">
  <div class="portfolio-projects__index">
    <h2 id="projects">Projects</h2>
    <nav class="portfolio-projects__years" aria-label="Projects by year">
      <a href="#p6">2026</a>
      <a href="#p4">2025</a>
    </nav>
  </div>
  <div class="portfolio-projects__list">
    <article class="portfolio-project" id="p6">
      <div class="paper-figure"><img src="/assets/media/portfolio/FARO.webp" width="796" height="480" alt="Evidence routing in FARO" loading="lazy"></div>
      <div class="portfolio-project__meta">
        <p class="portfolio-date">May 2026 – Jun. 2026</p>
        <p>Course Project</p>
      </div>
      <div>
        <h3>Well Begun Is Half Solved: Future-Aware Route Optimization for Long Narrative Question Answering</h3>
        <p>Plans an evidence route before answering questions about long narratives.</p>
        <div class="portfolio-links portfolio-project__links">
          <a href="/files/FARO.pdf" aria-label="FARO report"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Report</a>
          <a href="https://github.com/Bellissimo-AI/FARO" aria-label="FARO code"><i class="fa-brands fa-github" aria-hidden="true"></i> Code</a>
        </div>
      </div>
    </article>
    <article class="portfolio-project" id="p5">
      <div class="paper-figure"><img src="/assets/media/images/kosum_pipeline.png" width="1840" height="748" alt="Multimodal editing guidance pipeline in KoSum" loading="lazy"></div>
      <div class="portfolio-project__meta">
        <p class="portfolio-date">Mar. 2026 – Jun. 2026</p>
        <p>Course (Capstone) Project</p>
      </div>
      <div>
        <h3>Beyond Highlight Detection: Most-Replayed Driven Multimodal Analysis of Korean YouTube Videos for Highlight Editing Guidance</h3>
        <p>Uses replay patterns and multimodal cues to guide highlight editing in Korean YouTube videos.</p>
        <div class="portfolio-links portfolio-project__links">
          <a href="/kosum/" aria-label="KoSum project page"><i class="fa-solid fa-display" aria-hidden="true"></i> Project Page</a>
          <a href="/files/KoSum_report.pdf?v=20260614" aria-label="KoSum report"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Report</a>
          <a href="https://github.com/iontail/dsc.git" aria-label="KoSum code"><i class="fa-brands fa-github" aria-hidden="true"></i> Code</a>
          <a href="https://huggingface.co/datasets/iontail/KoSum" aria-label="KoSum dataset"><img src="/images/huggingface-color.png" alt="" width="18" height="18"> Dataset</a>
        </div>
      </div>
    </article>
    <article class="portfolio-project" id="p4">
      <div class="paper-figure"><img src="/assets/media/portfolio/Rethinking.webp" width="994" height="468" alt="Two examples comparing the original image, diffusion generation, DiffuseMix, and the proposed blending method" loading="lazy"></div>
      <div class="portfolio-project__meta">
        <p class="portfolio-date">Oct. 2025 – Nov. 2025</p>
        <p>Course Project</p>
      </div>
      <div>
        <h3>Rethinking Diffusion-Based Augmentation: Why Single Prompt Fails</h3>
        <p>Tests how using a single prompt to generate training images affects generalization.</p>
        <div class="portfolio-links portfolio-project__links">
          <a href="/files/Rethinking.pdf" aria-label="Rethinking Diffusion-Based Augmentation report"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Report</a>
          <a href="https://github.com/iontail/gdl_term" aria-label="Rethinking Diffusion-Based Augmentation code"><i class="fa-brands fa-github" aria-hidden="true"></i> Code</a>
        </div>
      </div>
    </article>
    <article class="portfolio-project" id="p3">
      <div class="paper-figure"><img src="/assets/media/portfolio/N_TIDE.webp" width="800" height="326" alt="N-TIDE model architecture" loading="lazy"></div>
      <div class="portfolio-project__meta">
        <p class="portfolio-date">May 2025 – Jun. 2025</p>
        <p>Course Project</p>
      </div>
      <div>
        <h3>N-TIDE: Debiasing Unimodal Vision Models via Neutral Text Inversion with CLIP</h3>
        <p>Uses neutral text inversion with CLIP to reduce bias in vision models.</p>
        <div class="portfolio-links portfolio-project__links">
          <a href="/files/N_TIDE.pdf" aria-label="N-TIDE report"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Report</a>
          <a href="https://github.com/iontail/N-TIDE" aria-label="N-TIDE code"><i class="fa-brands fa-github" aria-hidden="true"></i> Code</a>
        </div>
      </div>
    </article>
    <article class="portfolio-project" id="p2">
      <div class="paper-figure"><img src="/assets/media/portfolio/BRNet.webp" width="800" height="279" alt="Day-to-night detection architecture in BRNet" loading="lazy"></div>
      <div class="portfolio-project__meta">
        <p class="portfolio-date">Mar. 2025 – Jun. 2025</p>
        <p>Undergraduate Research Program</p>
      </div>
      <div>
        <h3>BRNet: Bio-Receptor Networks for Object Detection with Zero-Shot Domain Adaptation</h3>
        <p>Uses luminance cues to adapt an object detector from daytime to nighttime scenes.</p>
        <div class="portfolio-links portfolio-project__links">
          <a href="/files/BRNet.pdf" aria-label="BRNet report"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Report</a>
          <a href="https://github.com/iontail/BRNet" aria-label="BRNet code"><i class="fa-brands fa-github" aria-hidden="true"></i> Code</a>
        </div>
      </div>
    </article>
    <article class="portfolio-project" id="p1">
      <div class="paper-figure"><img src="/assets/media/portfolio/CoReaP.webp" width="800" height="320" alt="Image inpainting architecture in CoReaP" loading="lazy"></div>
      <div class="portfolio-project__meta">
        <p class="portfolio-date">Jan. 2025 – Mar. 2025</p>
        <p>AI Research Competition</p>
      </div>
      <div>
        <h3>CoReaP: Collaborative Reconstruction with Assistive Priors</h3>
        <p>Reconstructs missing image regions with separate paths for structure and fine detail.</p>
        <div class="portfolio-links portfolio-project__links">
          <a href="/files/CoReaP.pdf" aria-label="CoReaP report"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Report</a>
          <a href="https://github.com/rkdrn79/CoReaP" aria-label="CoReaP code"><i class="fa-brands fa-github" aria-hidden="true"></i> Code</a>
        </div>
      </div>
    </article>
  </div>
</section>

<div class="portfolio-background">
  <section class="portfolio-section" aria-labelledby="education">
    <h2 id="education">Education</h2>
    <article class="portfolio-entry">
      <p class="portfolio-date">Mar. 2021 – Present</p>
      <h3>Sungkyunkwan University</h3>
      <p>B.S. in Applied Artificial Intelligence</p>
      <p>Seoul, South Korea</p>
    </article>
  </section>

  <section class="portfolio-section portfolio-experience" aria-labelledby="experience">
    <h2 id="experience">Experience</h2>
    <ol class="portfolio-timeline" role="list" reversed>
      <li class="portfolio-timeline__item">
        <img class="portfolio-timeline__mark" src="/images/snu-emblem.png" alt="" width="58" height="58">
        <div class="portfolio-entry">
          <p class="portfolio-date"><time datetime="2026-05">May 2026</time> – Present</p>
          <h3><a href="https://viplab.snu.ac.kr/" target="_blank" rel="noopener">VIP (Visual Information Processing) Lab</a></h3>
          <p>Undergraduate Research Intern · Advisor: Prof. Joonseok Lee</p>
          <p>Seoul National University, Seoul, South Korea</p>
        </div>
      </li>
      <li class="portfolio-timeline__item">
        <img class="portfolio-timeline__mark" src="/images/skku-emblem.png" alt="" width="58" height="58">
        <div class="portfolio-entry">
          <p class="portfolio-date"><time datetime="2025-09">Sep. 2025</time> – <time datetime="2025-12">Dec. 2025</time></p>
          <h3><a href="https://ell.skku.edu/" target="_blank" rel="noopener">Efficient Learning Laboratory (ELL)</a></h3>
          <p>Undergraduate Research Intern · Advisor: Prof. Hankook Lee</p>
          <p>Sungkyunkwan University, Suwon, South Korea</p>
        </div>
      </li>
    </ol>
  </section>

  <section class="portfolio-section" aria-labelledby="awards">
    <h2 id="awards">Awards</h2>
    <article class="portfolio-entry">
      <p class="portfolio-date">Jun. 2025</p>
      <h3>Dacon 2025 Bias-A-Thon <span class="portfolio-award">Top 4</span></h3>
      <p>Developed prompt engineering and RAG methods for generating fair responses under biased scenarios.</p>
    </article>
  </section>
</div>
