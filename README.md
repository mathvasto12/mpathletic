# MP Athletic Store · Catálogo e Sistema de Vendas

Sistema web da **MP Athletic Store**, loja de moda e artigos esportivos de Manaus que vende pelo Instagram. O projeto tem duas partes que compartilham o mesmo banco de dados em tempo real:

| Parte | Endereço | Para quem |
|---|---|---|
| **Catálogo público** | [mathvasto12.github.io/mpathletic](https://mathvasto12.github.io/mpathletic) | Clientes |
| **Vendas & Estoque** | [mathvasto12.github.io/mpathletic/admin](https://mathvasto12.github.io/mpathletic/admin) | Somente o dono da loja (login Google) |

Está em uso real na operação da loja.

## Funcionalidades

### Catálogo público
- Vitrine com foto, cores e tamanhos de cada modelo, com filtro por categoria e sem exibir preços.
- Sacola de compras com modelo, cor, tamanho e quantidade, salva no navegador.
- Ao finalizar, o cliente informa nome e WhatsApp e o pedido abre pronto no WhatsApp da loja.
- Atualização ao vivo: o que muda no estoque aparece no catálogo em segundos, sem recarregar a página.

### Vendas & Estoque (admin)
- **Painel**: faturamento, lucro, ticket médio, valores a receber e encomendas em aberto por período.
- **Vender**: registro de vendas com desconto, frete, forma de pagamento e baixa automática do estoque.
- **Estoque**: um cadastro por modelo, com várias cores e quantidade por tamanho (P ao GG), alerta de estoque mínimo e entradas de mercadoria.
- **Encomendas**: pedidos de peças fora de estoque, com sinal, previsão de chegada, status e fotos.
- **Catálogo interno**: biblioteca de modelos com fotos, geração de **PDF** e de **imagens para Stories**.
- **Backup**: importação dos dados em JSON.

## Tecnologias

- **HTML, CSS e JavaScript** (sem framework), com módulos ES e `async/await`.
- **Firebase Firestore**: banco NoSQL com sincronização em tempo real (`onSnapshot`) e cache offline.
- **Firebase Authentication**: login com Google.
- **Firestore Security Rules**: controle de acesso no próprio banco.
- **GitHub Pages**: hospedagem estática gratuita, com deploy a cada `git push`.
- **jsPDF** e **Canvas API**: geração de PDF e de imagens.
- **WhatsApp (wa.me)**: envio do pedido com mensagem pré-formatada.
- **Playwright**: testes de ponta a ponta com um Firebase simulado.
- **Python**: scripts de apoio (tratamento das fotos e geração do backup).

## Arquitetura

```
/
├── index.html           Catálogo público: lê config/publico e fotos ao vivo
├── admin/
│   ├── index.html       Sistema de vendas e estoque (SPA)
│   └── firebase-shim.js Camada que liga o app ao Firebase (banco, login, fotos, downloads)
├── firebase-config.js   Configuração do projeto Firebase
├── fotos-lista.js       Lista das fotos servidas como arquivos estáticos
├── fotos/               Fotos dos produtos (JPEG otimizado)
└── firestore.rules      Regras de segurança do banco
```

**Coleções no Firestore:** `produtos` (um documento por cor do modelo), `vendas`, `encomendas`, `entradas`, `fotos` (imagens enviadas pelo admin, comprimidas) e `config` (`loja` e `publico`).

**Separação público × privado:** o sistema gera um resumo do catálogo **sem preços nem custos** em `config/publico`. As regras do banco permitem leitura pública apenas desse documento e das fotos. Todo o resto (vendas, custos, clientes, estoque) só pode ser lido e alterado pelo e-mail do dono.

```
rules: tudo                  → só o dono (e-mail verificado)
       config/publico, fotos → leitura pública
```

## Como rodar localmente

1. Clone o repositório.
2. Ajuste `firebase-config.js` com os dados do seu projeto Firebase e o e-mail do administrador.
3. Sirva a pasta com qualquer servidor estático, por exemplo `python3 -m http.server 8000`.
4. Abra `http://localhost:8000` (catálogo) e `http://localhost:8000/admin` (sistema).
   - Para o login Google funcionar, adicione o domínio em *Firebase → Authentication → Domínios autorizados*.

## Autor

**Matheus Pinto**, que concebeu e conduziu o projeto e opera o sistema na loja.
