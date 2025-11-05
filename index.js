const express = require('express');
const cors = require('cors');
const mysql = require('mysql');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const axios = require('axios');


const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'Bomdebola2804!',
  database: 'Pizzaria',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});


app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* ===================== CLIENTE ===================== */ 

app.route('/pedido')
  .post((req, res) => {
    const { nome, telefone, endereco, status } = req.body;

    if (!nome || !telefone || !endereco || !status) {
      return res.status(400).json({ erro: 'Precisa enviar nome, telefone, endereço e status' });
    }

    pool.query(
      'INSERT INTO Cliente (NomeCliente, TelefoneCliente, EnderecoCliente, StatusCliente) VALUES (?, ?, ?, ?)',
      [nome, telefone, endereco, status],
      (err, results) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ erro: 'Erro ao adicionar item' });
        }
        res.status(201).json({ mensagem: 'Item adicionado com sucesso' });
      }
    );
  })

  .get((req, res) => {
    pool.query('SELECT * FROM Cliente', (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao buscar pedidos' });
      }
      if (results.length === 0) {
        return res.status(200).json({ mensagem: 'Pedido vazio' });
      }
      res.json(results);
    });
  });

app.get('/pedido/procurarcliente/:busca', (req, res) => {
  const busca = req.params.busca;

  pool.query(
    'SELECT * FROM Cliente WHERE NomeCliente = ? OR TelefoneCliente = ?',
    [busca, busca],
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao buscar cliente' });
      }
      if (results.length === 0) {
        return res.status(404).json({ mensagem: 'Cliente não encontrado' });
      }
      res.json(results);
    }
  );
});


app.delete('/pedido/:id', (req, res) => {
  const id = req.params.id;

  pool.query('DELETE FROM Cliente WHERE IdCliente = ?', [id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ erro: 'Erro ao excluir item' });
    }
    if (results.affectedRows === 0) {
      return res.status(404).json({ erro: 'Item não encontrado' });
    }
    res.json({ mensagem: 'Item excluído' });
  });
});

app.put('/pedido/:id', (req, res) => {
  const id = req.params.id;
  const { nome, telefone, endereco, status } = req.body;

  if (!nome || !telefone || !endereco || !status) {
    return res.status(400).json({ erro: 'Precisa enviar nome, telefone, endereço e status' });
  }

  pool.query(
    'UPDATE Cliente SET NomeCliente = ?, TelefoneCliente = ?, EnderecoCliente = ?, StatusCliente = ? WHERE IdCliente = ?',
    [nome, telefone, endereco, status, id],
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao alterar item' });
      }
      if (results.affectedRows === 0) {
        return res.status(404).json({ erro: 'Item não encontrado' });
      }
      res.json({ mensagem: 'Item alterado' });
    }
  );
});

app.put('/pedido/status/:id', (req, res) => {
  const id = req.params.id;
  const { status } = req.body;

  pool.query(
    'UPDATE Cliente SET StatusCliente = ? WHERE IdCliente = ?',
    [status, id],
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao alterar status' });
      }
      if (results.affectedRows === 0) {
        return res.status(404).json({ erro: 'Item não encontrado' });
      }
      res.json({ mensagem: 'Status alterado' });
    }
  );
});

/* ===================== UPLOAD DE IMAGEM ===================== */ 

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ erro: 'Nenhum arquivo foi enviado.' });
  }

  const filePath = req.file.path; 
  const newFileName = req.file.filename + '.png'; 
  const newFilePath = path.join('uploads', newFileName);

  // Sempre converte (mesmo se já for PNG — sharp não estraga)
  sharp(filePath)
    .toFormat('png')
    .toFile(newFilePath, (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao processar imagem' });
      }

      fs.unlink(filePath, (err) => {
        if (err) console.error('Erro ao remover o arquivo original:', err);
      });

      res.json({ filePath: newFileName });
    });
});

/* ===================== PIZZA ===================== */ 

app.route('/pedido/pizza')
  .post((req, res) => {
    const { nomePizza, ingredientePizza, precoPizza, statusPizza, filePath } = req.body;

    if (!nomePizza || !ingredientePizza || !precoPizza || !statusPizza || !filePath) {
      return res.status(400).json({ erro: 'Precisa enviar nome da pizza, ingredientes, preço, status e imagem' });
    }

    pool.query(
      'INSERT INTO Pizza (NomePizza, IngredientesPizza, NomeImgPizza, PrecoPizza, StatusPizza) VALUES (?, ?, ?, ?, ?)',
      [nomePizza, ingredientePizza, filePath, precoPizza, statusPizza],
      (err, results) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ erro: 'Erro ao adicionar pizza' });
        }
        res.status(201).json({ mensagem: 'Pizza adicionada com sucesso' });
      }
    );
  })

  .get((req, res) => {
    pool.query('SELECT * FROM Pizza', (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao buscar pizzas' });
      }
      if (results.length === 0) {
        return res.status(200).json({ mensagem: 'Nenhuma pizza cadastrada' });
      }
      res.json(results);
    });
  });


app.delete('/pedido/pizza/:id', (req, res) => {
  const id = req.params.id;

  pool.query('DELETE FROM Pizza WHERE IdPizza = ?', [id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ erro: 'Erro ao excluir pizza' });
    }
    if (results.affectedRows === 0) {
      return res.status(404).json({ erro: 'Pizza não encontrada' });
    }
    res.json({ mensagem: 'Pizza excluída' });
  });
});

app.put('/pedido/pizza/:id', (req, res) => {
  const id = req.params.id;
  const { nomePizza, ingredientePizza, precoPizza, statusPizza, filePath } = req.body;

  if (!nomePizza || !ingredientePizza || !precoPizza || !statusPizza) {
    return res.status(400).json({ erro: 'Precisa enviar nome, ingredientes, preço e status' });
  }

  let sql, params;

  if (filePath) {
    const nomeImgPizza = path.basename(filePath);
    sql = 'UPDATE Pizza SET NomePizza = ?, IngredientesPizza = ?, NomeImgPizza = ?, PrecoPizza = ?, StatusPizza = ? WHERE IdPizza = ?';
    params = [nomePizza, ingredientePizza, nomeImgPizza, precoPizza, statusPizza, id];
  } else {
    sql = 'UPDATE Pizza SET NomePizza = ?, IngredientesPizza = ?, PrecoPizza = ?, StatusPizza = ? WHERE IdPizza = ?';
    params = [nomePizza, ingredientePizza, precoPizza, statusPizza, id];
  }

  pool.query(sql, params, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ erro: 'Erro ao alterar pizza' });
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({ erro: 'Pizza não encontrada' });
    }

    res.json({ mensagem: 'Pizza alterada com sucesso' });
  });
});



app.put('/pedido/pizza/status/:id', (req, res) => {
  const id = req.params.id;
  const { novoStatusPizza2 } = req.body;

  pool.query(
    'UPDATE Pizza SET StatusPizza = ? WHERE IdPizza = ?',
    [novoStatusPizza2, id],
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao alterar status' });
      }
      if (results.affectedRows === 0) {
        return res.status(404).json({ erro: 'Pizza não encontrada' });
      }
      res.json({ mensagem: 'Status da pizza alterado' });
    }
  );
});

/*  ===================== CONSULTAS ===================== */

app.get('/pedido/consulta', (req, res) => {
  pool.query(`
    SELECT Pedidos.NumPedidos, Cliente.NomeCliente, Pizza.NomePizza, Pedidos.Qtde, Pedidos.StatusPedido, Pedidos.ValorTotal, Pedidos.FormPagamento, Pedidos.DataPedido, Pedidos.DataEntrega
    FROM Pedidos
    JOIN Cliente ON Pedidos.CodCliente = Cliente.IdCliente
    JOIN Pizza ON Pedidos.CodPizza = Pizza.IdPizza
    WHERE Pedidos.StatusPedido IN ('Pedido feito aguardando pagamento', 'Pedido pago e em preparação')
  `, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ erro: 'Erro ao buscar pedidos' });
    }
    if (results.length === 0) {
      return res.status(200).json({ mensagem: 'Nenhum pedido encontrado' });
    }
    res.json(results);
  });
});

app.get('/pedido/consulta/atendimento', (req, res) => {
  pool.query(`
    SELECT Pedidos.NumPedidos, Cliente.NomeCliente, Pizza.NomePizza, Pedidos.Qtde, Pedidos.StatusPedido, Pedidos.ValorTotal, Pedidos.FormPagamento, Pedidos.DataPedido, Pedidos.DataEntrega
    FROM Pedidos
    JOIN Cliente ON Pedidos.CodCliente = Cliente.IdCliente
    JOIN Pizza ON Pedidos.CodPizza = Pizza.IdPizza
    WHERE Pedidos.StatusPedido = 'Pedido atendido e entregue'
  `, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ erro: 'Erro ao buscar pedidos' });
    }
    if (results.length === 0) {
      return res.status(200).json({ mensagem: 'Nenhum pedido encontrado' });
    }
    res.json(results);
  });
});

app.get('/pedido/consulta/nome/:nome', (req, res) => {
  const nomeCliente = req.params.nome;
  pool.query(`
    SELECT Pedidos.NumPedidos, Cliente.NomeCliente, Pizza.NomePizza, Pedidos.Qtde, Pedidos.StatusPedido, Pedidos.ValorTotal, Pedidos.FormPagamento, Pedidos.DataPedido, Pedidos.DataEntrega
    FROM Pedidos
    JOIN Cliente ON Pedidos.CodCliente = Cliente.IdCliente
    JOIN Pizza ON Pedidos.CodPizza = Pizza.IdPizza
    WHERE Cliente.NomeCliente = ?
  `, [nomeCliente], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ erro: 'Erro ao buscar pedidos do cliente' });
    }
    if (results.length === 0) {
      return res.status(404).json({ mensagem: 'Nenhum pedido encontrado para o cliente' });
    }
    res.json(results);
  });
});






/* ===================== Carrinho ===================== */ 

app.get('/pesquisarCliente', (req, res) => {
  const { nomeTelefone } = req.query;
  
  pool.query(`SELECT * FROM Cliente WHERE NomeCliente LIKE ? OR TelefoneCliente LIKE ?`, [`%${nomeTelefone}%`, `%${nomeTelefone}%`], (err, results) => {
    if (err) {
      console.error('Erro ao pesquisar cliente:', err);
      return res.status(500).json({ error: 'Erro ao pesquisar cliente' });
    }
    res.status(200).json(results);
  });
});

app.get('/pedido/pizzas', (req, res) => {
  pool.query(
    'SELECT * FROM Pizza WHERE StatusPizza = "Ativo"',
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao buscar pizzas' });
      }
      res.json(results);
    }
  );
});


app.post('/pedido/cadastrar', (req, res) => {
  const { cliente, pizza, quantidade, pagamento, total } = req.body;

  const dataPedido = new Date();
  const dataEntrega = new Date();

  const statusPedido = pagamento == 2
    ? 'Pedido pago e em preparação'
    : 'Pedido feito aguardando pagamento';

  pool.query(
    `INSERT INTO Pedidos 
      (CodCliente, CodPizza, Qtde, StatusPedido, ValorTotal, FormPagamento, DataPedido, DataEntrega)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [cliente, pizza, quantidade, statusPedido, total, pagamento, dataPedido, dataEntrega],
    (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ erro: 'Erro ao cadastrar pedido' });
      }
      res.json({ mensagem: 'Pedido cadastrado com sucesso', pedidoId: result.insertId });
    }
  );
});

app.put('/alterarStatus', (req, res) => {
  const { pedidoId, status } = req.body;

  pool.query(`UPDATE Pedidos SET StatusPedido = ? WHERE NumPedidos = ?`, [status, pedidoId], (err, result) => {
    if (err) {
      console.error('Erro ao alterar status do pedido:', err);
      return res.status(500).json({ error: 'Erro ao alterar status do pedido' });
    }
    res.status(200).json({ mensagem: 'Status do pedido alterado com sucesso!' });
  });
});






// Configurar cliente da API do cartão
const cartaoService = axios.create({
  baseURL: 'http://localhost:8080/cartao',
});

app.post('/comprar', async (req, res) => {
  const { numeroCartao, valorCompra } = req.body;

  async function realizarCompra(numeroCartao, valor) {
    const response = await cartaoService.post('/compras', {
      numeroCartao,
      valor,
    });
    return response.data;
  }

  async function consultarSaldo(numeroCartao) {
    const response = await cartaoService.get(`/saldo/${numeroCartao}`);
    return response.data;
  }

  try {
    const mensagemCompra = await realizarCompra(numeroCartao, valorCompra);
    const saldoAtual = await consultarSaldo(numeroCartao);

    res.json({
      mensagemCompra,
      saldoAtual,
    });

  } catch (error) {
    if (error.response) {
      res.status(400).json(error.response.data);
    } else {
      res.status(500).json({ erro: error.message });
    }
  }
});



// Inicia o servidor
app.listen(port, function () {
  console.log(`Servidor rodando em http://localhost:${port}`);
});