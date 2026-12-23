# 🌴 Mala Viajante

Aplicativo web (PWA) para organizar listas de viagem de forma prática, visual e sincronizada na nuvem, seja para montar a sua mala individual ou planejar uma viagem em grupo em tempo real.

👉 **[Acessar o Mala Viajante agora](https://mala-viajante.vercel.app)**

---

## ✨ Funcionalidades

- **👤 Minha Mala (Individual):** monte sua lista de itens, marque o que já está guardado e acompanhe a barra de progresso em tempo real.
- **☁️ Conta e Sincronização na Nuvem:** entre com **Google** ou **E-mail e senha** para acessar a mesma mala no computador e no celular.
- **🖼️ Perfil Personalizável:** aba lateral de perfil para alterar nome de exibição e foto.
- **👥 Viagem em Grupo em Tempo Real:** crie salas com **nome da viagem** e **código personalizado**, compartilhe o link e edite a lista junto com outras pessoas ao vivo.
- **🧳 Organização por Bolsas:** defina quantas **malas**, **necessaires** e **bolsas de praia** vai levar e alterne a visualização por **categoria** ou **por bolsa**.
- **💡 Lembrete de Essenciais:** sugestões rápidas para não esquecer itens importantes (protetor solar, documentos, carregador, etc.).
- **📱 Instalável no Celular (PWA):** funciona como aplicativo na tela inicial do Android e do iPhone.

---

## 📱 Como instalar no celular

- **Android (Chrome):** abra o link, toque nos três pontinhos (`⋮`) e selecione **Instalar aplicativo** ou **Adicionar à tela inicial**.
- **iPhone (Safari):** abra o link no Safari, toque no botão **Compartilhar** e selecione **Adicionar à Tela de Início**.

---

## 🛠️ Tecnologias utilizadas

- **HTML5, CSS3 e JavaScript (ES Modules)**
- **Firebase Authentication** (Login com Google e E-mail/Senha)
- **Firebase Realtime Database** (Sincronização ao vivo de malas individuais e salas em grupo)
- **PWA** (Manifest + Service Worker)
- **Vercel** (Hospedagem e deploy contínuo via GitHub)

---

## 📁 Estrutura do projeto

```text
mala-viajante/
├── index.html      # Estrutura principal da aplicação
├── style.css       # Estilização responsiva e animações
├── script.js       # Lógica do checklist, perfil, autenticação e Firebase
├── manifest.json   # Configurações de instalação do PWA
├── sw.js           # Service Worker
└── icon.svg        # Ícone da aplicação

