<template>
  <div class="container">
    <header>
      <h1>Nuxt ⇄ Next</h1>
      <nav>
        <NuxtLink to="/">Todos</NuxtLink>
        <NuxtLink to="/proxy">ผ่าน Proxy</NuxtLink>
        <NuxtLink to="/fetch-methods">วิธี fetch ใน Nuxt</NuxtLink>
      </nav>
    </header>
    <NuxtPage />
  </div>
</template>

<style>
body { font-family: system-ui, sans-serif; background: #f6f7f9; margin: 0; color: #222; }
.container { max-width: 720px; margin: 32px auto; padding: 0 16px; }
header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
nav { display: flex; gap: 12px; }
nav a { color: #555; text-decoration: none; }
nav a.router-link-exact-active { color: #00a86b; font-weight: 600; }
.card { background: #fff; border-radius: 10px; padding: 16px; margin: 16px 0; box-shadow: 0 1px 3px #0001; }
button { cursor: pointer; border: 1px solid #ccc; background: #fff; border-radius: 6px; padding: 6px 10px; }
button.primary { background: #00a86b; color: #fff; border-color: #00a86b; }
input[type=text] { padding: 8px; border: 1px solid #ccc; border-radius: 6px; flex: 1; }
.row { display: flex; gap: 8px; align-items: center; }
.error { color: #c0392b; }
.muted { color: #888; font-size: 0.9em; }
code { background: #eef; padding: 1px 4px; border-radius: 4px; }
</style>
