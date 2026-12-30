<script setup lang="ts">
import { computed } from 'vue'
import { portfolioStore } from '@/data/store'
import MediaSmart from '@/components/MediaSmart.vue'

const resume = computed(() => portfolioStore.resume)
const site = computed(() => portfolioStore.site)
</script>

<template>
  <main id="main-content" class="container" style="padding:52px 0 88px;">
    <div class="about-grid" style="align-items:center;margin-bottom:52px;">
      <div class="about-portrait" style="max-width:300px;">
        <div class="ph" style="padding:0;overflow:hidden;">
          <MediaSmart :src="resume.photoUrl" :alt="site.brandName" />
        </div>
      </div>
      <div class="about-content">
        <div>
          <div class="section-kicker">Resume</div>
          <h1 class="section-title" style="font-size:clamp(2.2rem,4vw,3.1rem);">{{ site.brandName }}</h1>
        </div>
        <p v-for="(p, idx) in resume.summary" :key="idx">{{ p }}</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <a v-if="resume.pdfUrl" :href="resume.pdfUrl" target="_blank" rel="noopener" class="btn btn-primary">
            Download PDF ↗
          </a>
          <router-link to="/#games" class="btn btn-secondary">Explore Games</router-link>
        </div>
      </div>
    </div>

    <section class="section" style="padding-top:44px;">
      <div class="section-kicker">01 / Experience</div>
      <h2 class="section-title" style="margin-bottom:24px;">Work Experience</h2>
      <div style="display:flex;flex-direction:column;gap:16px;">
        <article v-for="exp in resume.experience" :key="`${exp.role}-${exp.company}`" class="editor-card" style="margin:0;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <h3 style="font-size:19px;">{{ exp.role }} — {{ exp.company }}</h3>
            <span class="tag">{{ exp.period }}</span>
          </div>
          <p style="margin-bottom:10px;">{{ exp.description }}</p>
          <div class="card-tags">
            <span v-for="t in exp.tags" :key="t" class="tag">{{ t }}</span>
          </div>
        </article>
      </div>
    </section>

    <section class="section" style="padding-top:44px;">
      <div class="postmortem-grid">
        <div class="pm-card">
          <div class="section-kicker">02 / Education</div>
          <div v-for="ed in resume.education" :key="ed.degree" style="margin-top:8px;">
            <h4>{{ ed.degree }}</h4>
            <p class="mono" style="font-size:11.5px;color:var(--ink-muted);margin:4px 0 8px;">{{ ed.school }} · {{ ed.period }}</p>
            <ul>
              <li v-for="h in ed.highlights" :key="h">{{ h }}</li>
            </ul>
          </div>
        </div>
        <div class="pm-card">
          <div class="section-kicker">03 / Honors &amp; Awards</div>
          <ul style="margin-top:10px;">
            <li v-for="a in resume.awards" :key="a">{{ a }}</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:44px;">
      <div class="section-kicker">04 / Skills</div>
      <h2 class="section-title" style="margin-bottom:22px;">Core Capabilities</h2>
      <div class="pillars-grid">
        <div v-for="group in resume.skillGroups" :key="group.title" class="pillar-card">
          <h4 style="margin-bottom:12px;">{{ group.title }}</h4>
          <div v-for="skill in group.items" :key="skill.name" style="margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
              <span>{{ skill.name }}</span>
              <span class="mono" style="font-size:11px;color:var(--ink-muted);">{{ skill.level }}/5</span>
            </div>
            <div style="height:6px;background:var(--paper-surface-2);border-radius:99px;overflow:hidden;border:1px solid var(--line);">
              <div :style="{ width: `${skill.level * 20}%`, height: '100%', background: 'var(--accent)' }"></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:44px;">
      <div class="section-kicker">05 / Leadership</div>
      <h2 class="section-title" style="margin-bottom:22px;">Volunteering &amp; Teaching</h2>
      <div class="craft-cards is-two" style="gap:18px;">
        <div v-for="v in resume.volunteering" :key="v.title" class="craft-card">
          <h4>{{ v.title }}</h4>
          <p>{{ v.description }}</p>
        </div>
      </div>
    </section>
  </main>
</template>
