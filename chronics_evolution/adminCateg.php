<?php
// admin/manage_categories.php - Panel de administración de categorías
session_start();
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true || $_SESSION['role'] !== 'admin') {
    header('Location: ../index.php');
    exit;
}

require_once '../utils/db_connect.php';

// Procesar acciones
if ($_POST['action'] ?? '') {
    if ($_POST['action'] === 'add_category') {
        $stmt = $pdo->prepare("INSERT INTO system_categories (category_name, display_name, is_other_category, sort_order) VALUES (?, ?, ?, ?)");
        $stmt->execute([
            $_POST['category_name'],
            $_POST['display_name'],
            $_POST['is_other_category'] ? 1 : 0,
            $_POST['sort_order']
        ]);
    } elseif ($_POST['action'] === 'update_category') {
        $stmt = $pdo->prepare("UPDATE system_categories SET display_name = ?, is_other_category = ?, sort_order = ?, is_active = ? WHERE id = ?");
        $stmt->execute([
            $_POST['display_name'],
            $_POST['is_other_category'] ? 1 : 0,
            $_POST['sort_order'],
            $_POST['is_active'] ? 1 : 0,
            $_POST['id']
        ]);
    }
}

// Obtener categorías
$categories = $pdo->query("SELECT * FROM system_categories ORDER BY sort_order, category_name")->fetchAll();
?>

<!DOCTYPE html>
<html>
<head>
    <title>Administrar Categorías</title>
</head>
<body>
    <h1>Administrar Categorías del Sistema</h1>
    
    <form method="POST">
        <h2>Agregar Nueva Categoría</h2>
        <input type="text" name="category_name" placeholder="Nombre interno" required>
        <input type="text" name="display_name" placeholder="Nombre para mostrar" required>
        <label>
            <input type="checkbox" name="is_other_category"> Es categoría "Other"
        </label>
        <input type="number" name="sort_order" placeholder="Orden" value="0">
        <input type="hidden" name="action" value="add_category">
        <button type="submit">Agregar</button>
    </form>
    
    <h2>Categorías Existentes</h2>
    <table border="1">
        <tr>
            <th>ID</th>
            <th>Nombre Interno</th>
            <th>Nombre Display</th>
            <th>Es Other</th>
            <th>Orden</th>
            <th>Activa</th>
            <th>Acciones</th>
        </tr>
        <?php foreach ($categories as $category): ?>
        <tr>
            <td><?= $category['id'] ?></td>
            <td><?= $category['category_name'] ?></td>
            <td>
                <form method="POST" style="display:inline;">
                    <input type="text" name="display_name" value="<?= $category['display_name'] ?>">
                    <input type="hidden" name="id" value="<?= $category['id'] ?>">
                    <input type="hidden" name="action" value="update_category">
                    <input type="checkbox" name="is_other_category" <?= $category['is_other_category'] ? 'checked' : '' ?>>
                    <input type="number" name="sort_order" value="<?= $category['sort_order'] ?>" style="width:60px;">
                    <input type="checkbox" name="is_active" <?= $category['is_active'] ? 'checked' : '' ?>>
                    <button type="submit">Actualizar</button>
                </form>
            </td>
            <td><?= $category['is_other_category'] ? 'Sí' : 'No' ?></td>
            <td><?= $category['sort_order'] ?></td>
            <td><?= $category['is_active'] ? 'Sí' : 'No' ?></td>
            <td></td>
        </tr>
        <?php endforeach; ?>
    </table>
</body>
</html>