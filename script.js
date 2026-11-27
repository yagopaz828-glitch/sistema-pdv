"use strict";

const formulario = document.getElementById("formulario-produto");
const campoNome = document.getElementById("nome-produto");
const campoPreco = document.getElementById("preco-produto");
const campoQuantidade = document.getElementById("quantidade-produto");
const campoPago = document.getElementById("valor-pago");

const listaProdutos = document.getElementById("lista-produtos");
const totalCompra = document.getElementById("total-compra");
const valorTroco = document.getElementById("valor-troco");
const mensagem = document.getElementById("mensagem");
const carrinhoVazio = document.getElementById("carrinho-vazio");

const botaoFinalizar = document.getElementById("finalizar-venda");
const botaoLimpar = document.getElementById("limpar-carrinho");

const recibo = document.getElementById("recibo");
const dataRecibo = document.getElementById("data-recibo");
const itensRecibo = document.getElementById("itens-recibo");
const totalRecibo = document.getElementById("total-recibo");
const pagoRecibo = document.getElementById("pago-recibo");
const trocoRecibo = document.getElementById("troco-recibo");

let carrinho = [];
let armazenamentoDisponivel = true;

const CHAVE = "pdv_carrinho_v1";
const LIMITE_CENTAVOS = 10_000_000_000;

function paraCentavos(valor) {
    return Math.round(valor * 100);
}

function moeda(centavos) {
    return (centavos / 100).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Exibe mensagens para o usuário.
function mostrarMensagem(texto, erro = false) {
    mensagem.textContent = texto;
    mensagem.style.color = erro ? "#b91c1c" : "#15803d";
}

function salvarDados() {
    try {
        localStorage.setItem(
            CHAVE,
            JSON.stringify({
                carrinho: carrinho,
                valorPago: campoPago.value
            })
        );

        armazenamentoDisponivel = true;
        return true;
    } catch (erro) {
        armazenamentoDisponivel = false;

        mostrarMensagem(
            "Não foi possível salvar os dados no navegador.",
            true
        );

        return false;
    }
}

// Recupera o carrinho salvo.
function carregarDados() {
    try {
        const dados = localStorage.getItem(CHAVE);

        if (dados === null) {
            return;
        }

        const recuperados = JSON.parse(dados);

        if (
            !recuperados ||
            !Array.isArray(recuperados.carrinho) ||
            recuperados.carrinho.length > 1000
        ) {
            throw new Error("Dados inválidos.");
        }

        const carrinhoValido = recuperados.carrinho.every(item =>
            item &&
            typeof item.nome === "string" &&
            item.nome.trim().length > 0 &&
            item.nome.length <= 100 &&
            Number.isSafeInteger(item.preco) &&
            item.preco > 0 &&
            item.preco <= LIMITE_CENTAVOS &&
            Number.isInteger(item.quantidade) &&
            item.quantidade >= 1 &&
            item.quantidade <= 9999 &&
            Number.isSafeInteger(item.preco * item.quantidade)
        );

        if (!carrinhoValido) {
            throw new Error("Carrinho inválido.");
        }

        carrinho = recuperados.carrinho.map(item => ({
            nome: item.nome,
            preco: item.preco,
            quantidade: item.quantidade
        }));

        const total = calcularTotal();

        if (total > LIMITE_CENTAVOS) {
            throw new Error("Total inválido.");
        }

        if (
            typeof recuperados.valorPago === "string" &&
            recuperados.valorPago.length <= 20
        ) {
            campoPago.value = recuperados.valorPago;
        }
    } catch (erro) {
        carrinho = [];
        campoPago.value = "";

        try {
            localStorage.removeItem(CHAVE);
        } catch (erroArmazenamento) {
            armazenamentoDisponivel = false;
        }

        mostrarMensagem(
            "Os dados salvos estavam inválidos. Comece uma nova compra.",
            true
        );
    }
}

function calcularTotal() {
    return carrinho.reduce((soma, item) => {
        return soma + item.preco * item.quantidade;
    }, 0);
}

function atualizarTela() {
    listaProdutos.replaceChildren();

    carrinho.forEach((item, indice) => {
        const linha = document.createElement("tr");

        const nome = document.createElement("td");
        nome.textContent = item.nome;

        const quantidade = document.createElement("td");
        quantidade.textContent = item.quantidade;

        const preco = document.createElement("td");
        preco.textContent = moeda(item.preco);

        const total = document.createElement("td");
        total.textContent = moeda(
            item.preco * item.quantidade
        );

        const acao = document.createElement("td");
        const botaoRemover = document.createElement("button");

        botaoRemover.type = "button";
        botaoRemover.className = "remover";
        botaoRemover.textContent = "Remover";

        botaoRemover.addEventListener("click", () => {
            carrinho.splice(indice, 1);

            salvarDados();
            atualizarTela();

            mostrarMensagem("Produto removido do carrinho.");
        });

        acao.appendChild(botaoRemover);

        linha.append(
            nome,
            quantidade,
            preco,
            total,
            acao
        );

        listaProdutos.appendChild(linha);
    });

    carrinhoVazio.hidden = carrinho.length > 0;

    const total = calcularTotal();
    totalCompra.textContent = moeda(total);

    const valorDigitado = campoPago.value;
    const valorNumerico = Number(valorDigitado);

    const pago =
        valorDigitado !== "" &&
        Number.isFinite(valorNumerico) &&
        valorNumerico >= 0
            ? paraCentavos(valorNumerico)
            : 0;

    valorTroco.textContent = moeda(
        pago >= total ? pago - total : 0
    );
}

formulario.addEventListener("submit", evento => {
    evento.preventDefault();

    const nome = campoNome.value.trim();
    const precoDigitado = campoPreco.value;
    const quantidadeDigitada = campoQuantidade.value;

    if (!nome || nome.length > 100) {
        mostrarMensagem("Informe um nome válido.", true);
        return;
    }

    if (
        precoDigitado === "" ||
        !Number.isFinite(Number(precoDigitado)) ||
        Number(precoDigitado) <= 0
    ) {
        mostrarMensagem("Informe um preço válido.", true);
        return;
    }

    if (
        quantidadeDigitada === "" ||
        !Number.isInteger(Number(quantidadeDigitada)) ||
        Number(quantidadeDigitada) < 1 ||
        Number(quantidadeDigitada) > 9999
    ) {
        mostrarMensagem("Informe uma quantidade válida.", true);
        return;
    }

    const preco = paraCentavos(Number(precoDigitado));
    const quantidade = Number(quantidadeDigitada);

    if (
        !Number.isSafeInteger(preco) ||
        preco < 1 ||
        preco > LIMITE_CENTAVOS
    ) {
        mostrarMensagem("Preço fora do limite permitido.", true);
        return;
    }

    const totalProduto = preco * quantidade;

    if (
        !Number.isSafeInteger(totalProduto) ||
        totalProduto > LIMITE_CENTAVOS
    ) {
        mostrarMensagem("Valor total do produto muito alto.", true);
        return;
    }

    if (carrinho.length >= 1000) {
        mostrarMensagem("Limite de produtos no carrinho atingido.", true);
        return;
    }

    const novoTotal = calcularTotal() + totalProduto;

    if (
        !Number.isSafeInteger(novoTotal) ||
        novoTotal > LIMITE_CENTAVOS
    ) {
        mostrarMensagem("O total da compra ultrapassa o limite.", true);
        return;
    }

    // Cria o produto sem apagar os anteriores.
    const novoItem = {
        nome: nome,
        preco: preco,
        quantidade: quantidade
    };

    carrinho.push(novoItem);

    // Atualiza os dados e a tabela.
    salvarDados();
    atualizarTela();

    // Limpa somente os campos do formulário.
    formulario.reset();
    campoQuantidade.value = "1";
    campoNome.focus();

    recibo.hidden = true;

    mostrarMensagem("Produto adicionado com sucesso!");
});

campoPago.addEventListener("input", () => {
    salvarDados();
    atualizarTela();
});

function gerarRecibo(total, pago, troco) {
    dataRecibo.textContent =
        new Date().toLocaleString("pt-BR");

    itensRecibo.replaceChildren();

    carrinho.forEach(item => {
        const linha = document.createElement("p");

        linha.textContent =
            `${item.nome} — ${item.quantidade} x ` +
            `${moeda(item.preco)} = ` +
            `${moeda(item.preco * item.quantidade)}`;

        itensRecibo.appendChild(linha);
    });

    totalRecibo.textContent = `Total: ${moeda(total)}`;
    pagoRecibo.textContent = `Valor recebido: ${moeda(pago)}`;
    trocoRecibo.textContent = `Troco: ${moeda(troco)}`;

    recibo.hidden = false;
}

botaoFinalizar.addEventListener("click", () => {
    const total = calcularTotal();

    if (carrinho.length === 0 || total <= 0) {
        mostrarMensagem(
            "Adicione produtos antes de finalizar.",
            true
        );
        return;
    }

    if (campoPago.value === "") {
        mostrarMensagem("Informe o valor recebido.", true);
        campoPago.focus();
        return;
    }

    const valorInformado = Number(campoPago.value);

    if (
        !Number.isFinite(valorInformado) ||
        valorInformado < 0 ||
        valorInformado > 100000000
    ) {
        mostrarMensagem("Valor recebido inválido.", true);
        return;
    }

    const pago = paraCentavos(valorInformado);

    if (pago < total) {
        mostrarMensagem(
            "O valor recebido é menor que o total da compra.",
            true
        );
        return;
    }

    const troco = pago - total;

    gerarRecibo(total, pago, troco);

    // Verifica se os dados podem ser preservados.
    if (!salvarDados()) {
        recibo.hidden = true;
        return;
    }

    mostrarMensagem("Comprovante pronto para impressão.");

    window.print();

    // O usuário decide se quer iniciar outra venda.
    if (
        confirm(
            "Deseja limpar o carrinho para iniciar uma nova venda?"
        )
    ) {
        limparCarrinho();
    }
});

function limparCarrinho() {
    carrinho = [];
    campoPago.value = "";
    recibo.hidden = true;

    try {
        localStorage.removeItem(CHAVE);
        armazenamentoDisponivel = true;
    } catch (erro) {
        armazenamentoDisponivel = false;

        mostrarMensagem(
            "Carrinho limpo na tela, mas os dados salvos não puderam ser apagados.",
            true
        );
    }

    atualizarTela();

    if (armazenamentoDisponivel) {
        mostrarMensagem("Carrinho pronto para uma nova venda.");
    }
}

botaoLimpar.addEventListener("click", () => {
    if (carrinho.length === 0) {
        mostrarMensagem("O carrinho já está vazio.");
        return;
    }

    if (confirm("Tem certeza de que deseja cancelar esta compra?")) {
        limparCarrinho();
    }
});

carregarDados();
atualizarTela();