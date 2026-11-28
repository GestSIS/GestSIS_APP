<template>
  <div class="container-fluid">
    <div class="row">
      <div class="sm:col-6">
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb m-5">
            <li class="breadcrumb-item">
              <router-link class="breadcrumb-link" :to="{ name: 'accueil' }">Accueil</router-link>
            </li>
            <li class="breadcrumb-divider" aria-hidden="true"></li>
            <li class="breadcrumb-item active" aria-current="page">
              <span class="breadcrumb-link active">Utilisateurs</span>
            </li>
          </ol>
        </nav>
      </div>
    </div>
    <div class="row">
      <div class="md:col-12">
        <base-navigation-tab
          :routes="[
            { to: { name: 'utilisateurs' }, texte: 'Utilisateurs' },
            {
              to: { name: 'utilisateurs-manquants' },
              texte: 'Sapeurs sans comptes',
            },
          ]"
        />
      </div>
      <router-view />
    </div>
  </div>
</template>
