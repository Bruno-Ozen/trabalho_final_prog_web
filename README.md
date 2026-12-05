# Dungeon Bomberman

## [Jogue agora no GitHub Pages](https://bruno-ozen.github.io/trabalho_final_prog_web/)

Jogo Bomberman de fantasia feito com HTML, CSS e JavaScript. Derrote criaturas, destrua blocos, encontre itens e registre seus resultados no ranking.

## Executar

Na raiz do projeto, inicie um servidor local:

```bash
python3 -m http.server 8000
```

Abra `http://localhost:8000` no navegador. A conexão com a internet é necessária para consultar as APIs públicas.

## Armazenamento local

O ranking é salvo no `localStorage` do navegador, na chave `bomberman_partidas_v1`, e permanece disponível após fechar ou recarregar a página. O CRUD permite criar um registro ao terminar uma partida, consultar o ranking, editar o nome do jogador e excluir registros.

## APIs públicas e enunciado

- **D&D 5e API** (`https://www.dnd5eapi.co/api/2014`): Fornece monstros, equipamentos e magias. Os atributos das criaturas determinam vida, velocidade e pontos de recompensa; equipamentos e magias aparecem nos baús e aprimoram alcance, dano ou capacidade das bombas.
- **Openverse Audio API** (`https://api.openverse.org/v1/audio/`): Busca efeitos de início, carregamento, bomba, explosão e coleta com licença CC0. Se o serviço de áudio estiver indisponível, a partida continua normalmente; os efeitos também podem ser desligados na tela.
- **Trilha sonora** (`trilha_bomberman.mp3`): Toca em loop durante a partida, para ao terminar e recomeça do início ao reiniciar.

Assim, o projeto atende ao enunciado ao usar HTML/CSS/JavaScript, implementar Bomberman, oferecer CRUD persistido no armazenamento local e consumir APIs públicas externas — a D&D 5e API fornece os dados do jogo, enquanto Openverse fornece os efeitos sonoros.