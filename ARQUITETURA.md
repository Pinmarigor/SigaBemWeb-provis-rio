# Arquitetura do SigaBem Gestor

## 1. Visão geral

O SigaBem Gestor é uma aplicação web de página única (SPA) para visualização de indicadores e informações geográficas de mobilidade. O navegador executa o frontend React e consulta serviços de autenticação, pessoas, ônibus e paradas. O mapa usa serviços públicos do OpenStreetMap.

**Origem das informações:** a organização e o comportamento do frontend descritos aqui foram verificados nos arquivos deste repositório, incluindo alterações locais existentes. Os detalhes dos serviços Windows, IIS, backends, banco e implantação são informações fornecidas pela equipe; seus códigos e configurações de produção não foram verificados neste repositório. Os diagramas combinam essas duas fontes e não comprovam o estado operacional dos serviços.

## 2. Escopo e responsabilidades

| Parte | Responsabilidade no Gestor | Evidência |
| --- | --- | --- |
| Frontend | Sessão, navegação, filtros, mapa e apresentação de indicadores | Código do repositório |
| sigabemAPI | Autenticação, identidade e consulta de pessoas com deficiência (PCD) | Chamadas do frontend e contexto da equipe |
| sigabemBusesAPI | Indicadores e localizações de ônibus; autorização de acesso | Chamadas do frontend e contexto da equipe |
| ApiCTM | Dados georreferenciados de paradas | Chamada do frontend e contexto da equipe |
| PostgreSQL | Dados consultados pela FastAPI sobre usuários, solicitações e localizações | Contexto da equipe |
| IIS | Entrada pública, publicação da SPA e encaminhamento às APIs | Contexto da equipe |

Este repositório contém o frontend; não permite inspecionar a implementação dos backends, as regras efetivas do IIS ou o esquema do banco.

## 3. Stack tecnológica

| Tecnologia | Uso confirmado |
| --- | --- |
| React 19, React DOM e TypeScript 5.9 | Interface, estado e contratos tipados |
| Vite 7 e plugin React | Desenvolvimento e build; base de produção configurada em `vite.config.ts` |
| React Router | Rotas e `BrowserRouter` com `BASE_URL` |
| Tailwind CSS 4, PostCSS e CSS global | Estilização |
| Leaflet e React Leaflet | Mapa, camadas e interações |
| Recharts | Gráficos do dashboard |
| Axios e Fetch | Axios na autenticação; Fetch nos demais serviços |
| react-hot-toast e lucide-react | Mensagens e ícones |
| ESLint e TypeScript | Verificação estática; scripts `lint` e `build` |

As versões acima correspondem às faixas declaradas no `package.json`, não necessariamente às versões instaladas. `jwt-decode` é dependência declarada; o fluxo de sessão analisado usa `/api/user` para obter a identidade.

## 4. Arquitetura geral

```mermaid
flowchart LR
    U[Usuário] --> B[Navegador: executa frontend React]
    subgraph W[Servidor Windows]
        I[IIS: ARR, URL Rewrite e proxy]
        S[Arquivos estáticos do frontend React]
        I --- S
        J[sigabemAPI: login, identidade e PCD]
        F[sigabemBusesAPI: dashboard e ônibus]
        C[ApiCTM: paradas]
        I -->|HTTP :8083| J
        I -->|HTTP :8090| F
        I -->|HTTP :8085| C
        F -->|HTTP :8083, valida identidade| J
    end
    B -->|HTTPS :443, SPA e APIs| I
    F -->|consulta de leitura| P[(PostgreSQL)]
    B -->|HTTPS: tiles| O[OpenStreetMap]
    B -->|HTTPS: geocodificação reversa| N[Nominatim]
```

Portas, protocolos internos, encaminhamento e responsabilidades dos backends são provenientes das informações e verificações da equipe fora deste repositório. A localização física do banco não foi confirmada. As requisições a tiles e ao Nominatim partem diretamente do navegador, conforme o código.

## 5. Organização do frontend

| Área | Arquivos e responsabilidade |
| --- | --- |
| Entrada e composição | `src/main.tsx` monta `App`; `src/App.tsx` compõe `BrowserRouter`, `AuthProvider` e `Layout`. `Layout` inclui navegação, rodapé e `Toaster`. |
| Rotas | `src/routes/Routes.tsx` define `/Login` pública e `/Home`, `/Dashboard`, `/Lines` e `/Notifications` protegidas por `PrivateRoute`. `/` e rotas desconhecidas redirecionam para login. |
| Autenticação | `features/auth/AuthProvider.tsx` gerencia identidade, restauração e saída; `AuthContext.tsx` disponibiliza o contexto; `LoginForm.tsx` captura credenciais e apresenta erros. |
| Mapa | `MapHome.tsx` reúne `BaseMap`, formulários e camadas `PcdLayer`, `StopLayer` e `GpsLayer`. `FiltersContainer` e formulários organizam filtros; `useMapFilters` mantém opções e estado. |
| Serviços | `mapService.ts` consulta e adapta dados; `geocodingService.ts` mantém fila e cache de endereços; `authenticatedFetch.ts` centraliza chamadas autenticadas à FastAPI. |
| Dashboard | `useDashboardData.ts` busca dados e controla carregamento/erro; `pages/Dashboard.tsx` apresenta indicadores, tabelas e gráficos. |
| Tipos e constantes | `types/auth.ts`, `dashboard.ts`, `map.ts`, `notifications.ts` e `common.ts` descrevem contratos usados na interface; `constants/map.ts` e `neighborhoods.ts` mantêm parâmetros e opções locais. |
| Notificações | `pages/Notifications.tsx`, tabelas e modal usam dados simulados e estado local. |

`Home` apresenta o mapa; `Lines` também renderiza `MapHome` e não implementa uma consulta específica de linhas. O item Administração no cabeçalho aponta para `#`, sem rota de administração implementada. A criação de notificações altera o estado local, sem envio ou persistência por API no código analisado.

## 6. APIs e serviços

- **sigabemAPI:** segundo a equipe, Java/Spring Boot, serviço Windows `sigabemAPI`, porta interna 8083. Emite JWT e fornece identidade e pesquisa de PCD.
- **sigabemBusesAPI:** segundo a equipe, Python/FastAPI/Uvicorn, serviço `sigabemBusesAPI`, porta interna 8090. Consulta o PostgreSQL em leitura, delega validação de identidade à API Java e verifica uma lista de identificadores autorizados configurada por ambiente.
- **ApiCTM:** segundo a equipe, serviço `apiCTM-PROD`, porta interna 8085; fornece paradas. Sua tecnologia interna não foi confirmada.
- **OpenStreetMap e Nominatim:** tiles e geocodificação reversa são solicitados pelo navegador. O serviço de geocodificação tem cache em memória, fila com intervalo mínimo de 1.100 ms e opção de nova tentativa.

## 7. Comunicação e endpoints

Caminhos abaixo são públicos em produção. A necessidade de autenticação distingue o que o frontend envia da política interna do serviço, que não foi auditada aqui.

| Método e caminho público | Finalidade | Responsável | Autenticação | Uso no frontend |
| --- | --- | --- | --- | --- |
| `POST /sigabem/api/login` | Enviar CPF e senha e receber token | Java | Sem bearer prévio | `AuthProvider.handleLogin` |
| `GET /sigabem/api/user` | Consultar identidade | Java | Bearer JWT | `AuthProvider`, login e restauração |
| `GET /sigabem/api/pcd/search` | Pesquisar PCD por idade, gênero, deficiência, cidade e bairro | Java | Bearer JWT enviado | `mapService.fetchPcds` / `PcdLayer` |
| `GET /sigabemgestor/api/dashboard` | Obter indicadores e séries | FastAPI | Bearer JWT | `useDashboardData` / `Dashboard` |
| `GET /sigabemgestor/api/buses` | Obter posições dos ônibus | FastAPI | Bearer JWT | `mapService.fetchBuses` / `GpsLayer` |
| `GET /apictm/stop` | Obter paradas | ApiCTM | Sem JWT nos testes de implantação | `mapService.fetchStops` / `StopLayer` |

Os caminhos efetivos dos serviços abaixo foram verificados pela equipe durante a implantação, fora deste repositório:

| Caminho público | Caminho interno efetivo | Porta |
| --- | --- | --- |
| `/sigabem/api/login` | `/sigabem/api/login` | 8083 |
| `/sigabem/api/user` | `/sigabem/api/user` | 8083 |
| `/sigabem/api/pcd/search` | `/sigabem/api/pcd/search` | 8083 |
| `/sigabemgestor/api/dashboard` | `/api/dashboard` | 8090 |
| `/sigabemgestor/api/buses` | `/api/buses` | 8090 |
| `/apictm/stop` | `/apictm/stop` | 8085 |

Os caminhos dos controllers Java, como `/api/user`, são relativos ao contexto `/sigabem`; o caminho efetivo do serviço inclui esse prefixo. A FastAPI consulta a Java por HTTP na porta 8083 em `/sigabem/api/user`. As regras de reescrita do IIS não estão disponíveis neste repositório.

Em desenvolvimento, `vite.config.ts` usa base `/` e proxy do servidor Vite para `/sigabem/api`, `/api/dashboard`, `/api/buses` e `/apictm`, com destinos ajustáveis por `DEV_JAVA_TARGET`, `DEV_FASTAPI_TARGET` e `DEV_CTM_TARGET`. Na produção, a base é `/sigabemgestor/`: `fastApiFetch` monta os caminhos da FastAPI a partir de `BASE_URL`, enquanto Java e ApiCTM usam caminhos absolutos na raiz. O proxy do Vite é exclusivo do servidor de desenvolvimento; em produção, IIS/ARR/URL Rewrite faz o encaminhamento e o fallback da SPA. A configuração efetiva do IIS foi fornecida pela equipe e não está confirmada pelo código do frontend.

## 8. Autenticação e autorização

```mermaid
sequenceDiagram
    actor U as Usuário
    participant F as Frontend / AuthProvider
    participant I as IIS
    participant J as sigabemAPI
    U->>F: Informa CPF e senha
    F->>I: POST /sigabem/api/login
    I->>J: Encaminha login
    J-->>F: JWT na resposta, via IIS
    F->>I: GET /sigabem/api/user (Bearer JWT)
    I->>J: Encaminha consulta de identidade
    J-->>F: Identidade, via IIS
    F->>F: Salva token em localStorage e identidade no contexto
    F-->>U: Navega para /Home
    U->>F: Acessa rota protegida
    F->>F: PrivateRoute verifica carregamento e usuário
```

O token só é salvo após a consulta de identidade bem-sucedida. Na inicialização, o provider tenta restaurar a sessão consultando novamente `/sigabem/api/user`; remove o token em 401/403. Outros erros impedem o estabelecimento do usuário nessa tentativa, mas não removem o token. Logout remove o token e redireciona ao login. A proteção de `PrivateRoute` é apenas de interface: autorização efetiva depende dos backends.

Segundo a equipe, o JWT tem CPF como subject e campos de emissão e expiração. A FastAPI consulta `/sigabem/api/user` na Java para validar a identidade e compara o identificador com uma lista de autorização configurada por variável de ambiente. Essa implementação e os valores da lista não estão neste repositório. A lista protege apenas os endpoints da FastAPI, não todo o Gestor:

| Escopo | Controle |
| --- | --- |
| Rotas React | Sessão autenticada verificada pela interface. |
| Dashboard e ônibus | JWT validado e identificador presente na lista de autorização da FastAPI. |
| Pesquisa de PCD | JWT da API Java; ausência de autorização granular identificada na análise estática anterior de código descompilado. |
| Paradas CTM | Acesso sem JWT confirmado pela equipe nos testes de implantação. |

Um usuário autenticado na Java, mas fora da lista da FastAPI, pode estabelecer sessão no frontend, embora não consiga acessar os dados protegidos pela FastAPI.

## 9. Fluxo e origem dos dados

```mermaid
sequenceDiagram
    participant F as Frontend: Dashboard
    participant I as IIS
    participant B as FastAPI
    participant J as API Java
    participant P as PostgreSQL
    F->>I: GET /sigabemgestor/api/dashboard (Bearer JWT)
    I->>B: Encaminha requisição
    alt Token ausente ou malformado
        B-->>I: HTTP 401
        I-->>F: HTTP 401
    else Token apresentado
        B->>J: HTTP :8083, valida em /sigabem/api/user
        alt Java rejeita token com 401 ou 403
            J-->>B: 401 ou 403
            B-->>I: HTTP 401
            I-->>F: HTTP 401
        else Java indisponível ou resposta inesperada
            J-->>B: Indisponibilidade ou resposta inesperada
            B-->>I: HTTP 503
            I-->>F: HTTP 503
        else Identidade válida
            J-->>B: Identidade
            B->>B: Verifica identificador autorizado
            alt Usuário não autorizado
                B-->>I: HTTP 403
                I-->>F: HTTP 403
            else Usuário autorizado
                B->>P: Consulta dados em leitura
                P-->>B: Resultados
                B-->>I: Dados do dashboard
                I-->>F: Resposta de sucesso
                F->>F: Atualiza indicadores e gráficos
            end
        end
    end
```

A chamada e a apresentação são verificadas no frontend; validação, autorização e consulta do banco representam o fluxo informado pela equipe. `DashboardStats` prevê totais de usuários, solicitações, linhas ativas e ônibus online, histórico, linhas e paradas mais solicitadas, resultados e origens das solicitações. A página usa gráficos de linhas, barras e rosca, além de estados de carregamento, erro e ausência de dados. A busca ocorre ao montar o hook, com cancelamento ao desmontar; não há atualização periódica nesse hook.

No mapa, `PcdLayer` busca pessoas quando os filtros mudam e desenha círculos por tipo de deficiência. Ao clicar no mapa, `StopLayer` busca a lista da ApiCTM, valida coordenadas e filtra no navegador as paradas em raio de 300 m por distância; resultados válidos são mantidos em cache em memória. Endereços são obtidos progressivamente por geocodificação reversa. `GpsLayer` busca ônibus imediatamente e a cada 10 segundos enquanto montada. Embora receba centro e raio, `fetchBuses` atualmente ignora esses argumentos e não envia filtro espacial à API. Dados de notificações e feedbacks são simulados no frontend.

## 10. Infraestrutura de implantação

Segundo a equipe, o Gestor está em servidor Windows do laboratório do IFPE Campus Recife, em [https://labgeo3.recife.ifpe.edu.br/sigabemgestor/](https://labgeo3.recife.ifpe.edu.br/sigabemgestor/). O IIS recebe HTTPS na porta 443, serve a SPA e utiliza ARR, URL Rewrite, proxy reverso e fallback para rotas da SPA. O Vite confirma a base de produção `/sigabemgestor/`; `BrowserRouter` usa essa base. A configuração do IIS e os serviços em execução não foram inspecionados.

O Vite carrega configuração por ambiente para os destinos de desenvolvimento; não é necessário registrar valores de arquivos `.env` neste documento. Variáveis de configuração do servidor devem permanecer fora do código e não ser confundidas com segredos seguros no bundle do navegador. O comando `npm run build` executa `tsc -b` e `vite build`; `npm run dev` inicia o servidor de desenvolvimento.

Segundo registro da equipe, fora deste repositório, o deploy ocorreu em 01/12/2026 e os 12 testes funcionais executados a partir de uma rede externa ao IFPE foram aprovados. No diagnóstico de 02/12/2026, foram verificados sete serviços em execução, quatro portas locais disponíveis e seis respostas HTTPS com os códigos esperados. Esses resultados refletem verificações nas respectivas datas e não garantem disponibilidade permanente.

## 11. Segurança

O contexto fornecido informa HTTPS, JWT, validação de identidade no backend e autorização por lista na FastAPI. Também informa que o proxy específico do Gestor restringe os endpoints publicados; as regras efetivas e sua abrangência não puderam ser verificadas aqui. A aplicação protege rotas na interface e inclui o bearer nas chamadas autenticadas. Configurações de destinos de desenvolvimento são separadas do código por variáveis, com valores padrão no Vite; isso não demonstra, por si só, a proteção de segredos na infraestrutura.

`fastApiFetch` trata 401 emitindo `session-invalid`, que provoca logout; 403 informa falta de permissão e 503 informa indisponibilidade. Falhas de rede e outros HTTP geram mensagens próprias. A busca de PCD implementa tratamento semelhante para 401/403/503; paradas e geocodificação têm seus próprios tratamentos. No login, 400/401/403 indicam credenciais inválidas; erros de identidade e indisponibilidade têm mensagens distintas. Essas mensagens não substituem controles no servidor.

## 12. Limitações e dívida técnica

- O JWT fica em `localStorage`, acessível a scripts executados na origem. Segundo a equipe, a chave de assinatura da Java é gerada na inicialização e não persiste; reiniciar a API pode invalidar tokens anteriores.
- Segundo análise estática anterior de código Java **descompilado**, determinados endpoints carecem de autorização granular. Isso não constitui auditoria completa do serviço em execução. A equipe informa que os registros de PCD usados nas demonstrações são fictícios; as limitações de autorização precisam ser corrigidas antes do uso de dados pessoais reais.
- Segundo a equipe, há CORS permissivo herdado da configuração compartilhada do IIS; a FastAPI depende da Java para autenticar requisições e usa uma lista configurada de autorizados, sem sistema completo de papéis e permissões.
- O frontend não comprova as regras de proxy, CORS, validação ou autorização dos servidores. Esquema de banco, SQL e versões dos backends não foram verificados. Os caminhos internos e o acesso sem JWT à ApiCTM foram informados a partir de verificações da equipe fora do repositório.
- A tela de notificações trabalha com dados simulados e estado volátil; Administração é apenas um link; a tela de linhas reutiliza o mapa. O filtro espacial de ônibus não é aplicado em `fetchBuses`. O mapa e a geocodificação dependem de serviços externos, e seus caches são apenas em memória.
