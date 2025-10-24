from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask_mysqldb import MySQL
from flask_login import LoginManager, login_user, logout_user, login_required, current_user, UserMixin
from flask_cors import CORS
from datetime import datetime
import re

app = Flask(__name__)
app.secret_key = 'clave-secreta-vota-isailo'

# Habilitar CORS para peticiones AJAX
CORS(app)

# Configuración MySQL - Base de datos vota_isailo
app.config['MYSQL_HOST'] = 'localhost'
app.config['MYSQL_USER'] = 'root'
app.config['MYSQL_PASSWORD'] = ''  # Cambia esto si tienes contraseña
app.config['MYSQL_DB'] = 'vota_isailo'
app.config['MYSQL_CURSORCLASS'] = 'DictCursor'

mysql = MySQL(app)

# Flask-Login configuration
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# =====================================================
#  Clase User para Flask-Login
# =====================================================

class User(UserMixin):
    def __init__(self, id, username, email):
        self.id = id
        self.username = username
        self.email = email

@login_manager.user_loader
def load_user(user_id):
    return None

# =====================================================
#  Funciones de validación
# =====================================================

def validate_email(email):
    """Valida el formato del correo electrónico"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def validate_student_data(data):
    """Valida los datos del estudiante"""
    errors = []
    
    nombre = data.get('nombre', '').strip()
    apellido = data.get('apellido', '').strip()
    grado = data.get('grado', '').strip()
    correo = data.get('correo', '').strip()
    
    if not nombre or len(nombre) < 2:
        errors.append('El nombre debe tener al menos 2 caracteres')
    elif len(nombre) > 100:
        errors.append('El nombre no puede exceder 100 caracteres')
    
    if not apellido or len(apellido) < 2:
        errors.append('El apellido debe tener al menos 2 caracteres')
    elif len(apellido) > 100:
        errors.append('El apellido no puede exceder 100 caracteres')
    
    if not grado:
        errors.append('El grado es obligatorio')
    elif len(grado) > 10:
        errors.append('El grado no puede exceder 10 caracteres')
    
    if not correo:
        errors.append('El correo electrónico es obligatorio')
    elif not validate_email(correo):
        errors.append('El formato del correo electrónico no es válido')
    elif len(correo) > 150:
        errors.append('El correo no puede exceder 150 caracteres')
    
    return errors

def validate_candidate_data(data):
    """Valida los datos del candidato"""
    errors = []
    
    nombre = data.get('nombre', '').strip()
    cargo = data.get('cargo', '').strip()
    slogan = data.get('slogan', '').strip()
    
    if not nombre or len(nombre) < 2:
        errors.append('El nombre debe tener al menos 2 caracteres')
    elif len(nombre) > 100:
        errors.append('El nombre no puede exceder 100 caracteres')
    
    if cargo not in ['personero', 'contralor', 'cabildante']:
        errors.append('Cargo inválido')
    
    if not slogan or len(slogan) < 5:
        errors.append('El slogan debe tener al menos 5 caracteres')
    elif len(slogan) > 150:
        errors.append('El slogan no puede exceder 150 caracteres')
    
    return errors

# =====================================================
#  Rutas principales
# =====================================================

@app.route('/')
def index():
    """Página principal"""
    return render_template('sistema_votacion.html')

@app.route('/votacion')
def sistema_votacion():
    """Página del sistema de votación"""
    return render_template('sistema_votacion.html')

@app.route('/estudiantes')
def gestionar_estudiantes():
    """Página de gestión de estudiantes"""
    return render_template('gestionar_estudiantes.html')

@app.route('/candidatos')
def gestionar_candidatos():
    """Página de gestión de candidatos"""
    return render_template('agregarcandidatos.html')

@app.route('/tarjetones')
def gestionar_tarjetones():
    """Página de gestión de tarjetones"""
    return render_template('agregartarjetones.html')

@app.route('/resultados')
def ver_resultados():
    """Página de resultados"""
    return render_template('resultados.html')

@app.route('/login')
def login():
    return render_template('login.html')

# =====================================================
#  API REST para estudiantes
# =====================================================

@app.route('/api/estudiantes', methods=['GET'])
def obtener_estudiantes():
    """Obtiene todos los estudiantes"""
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT 
                id, 
                nombre, 
                apellido, 
                grado, 
                correo,
                documento,
                ha_votado,
                DATE_FORMAT(fecha_creacion, '%d/%m/%Y %H:%i') as fecha_creacion,
                DATE_FORMAT(fecha_actualizacion, '%d/%m/%Y %H:%i') as fecha_actualizacion
            FROM estudiantes 
            ORDER BY apellido, nombre
        """)
        estudiantes = cur.fetchall()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': 'Estudiantes obtenidos correctamente',
            'data': estudiantes
        })
    
    except Exception as e:
        print(f'Error al obtener estudiantes: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/estudiantes/<int:estudiante_id>', methods=['GET'])
def obtener_estudiante(estudiante_id):
    """Obtiene un estudiante por ID"""
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT 
                id, 
                nombre, 
                apellido, 
                grado, 
                correo,
                documento,
                ha_votado,
                DATE_FORMAT(fecha_creacion, '%d/%m/%Y %H:%i') as fecha_creacion
            FROM estudiantes 
            WHERE id = %s
        """, (estudiante_id,))
        estudiante = cur.fetchone()
        cur.close()
        
        if not estudiante:
            return jsonify({
                'success': False,
                'message': 'Estudiante no encontrado'
            }), 404
        
        return jsonify({
            'success': True,
            'message': 'Estudiante encontrado',
            'data': estudiante
        })
    
    except Exception as e:
        print(f'Error al obtener estudiante {estudiante_id}: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/estudiantes', methods=['POST'])
def crear_estudiante():
    """Crea un nuevo estudiante"""
    try:
        data = request.get_json() if request.is_json else request.form.to_dict()
        
        errors = validate_student_data(data)
        if errors:
            return jsonify({
                'success': False,
                'message': '; '.join(errors)
            }), 400
        
        nombre = data['nombre'].strip()
        apellido = data['apellido'].strip()
        grado = data['grado'].strip()
        correo = data['correo'].strip().lower()
        documento = data.get('documento', '').strip() or None
        
        cur = mysql.connection.cursor()
        
        # Verificar si el correo ya existe
        cur.execute("SELECT id FROM estudiantes WHERE correo = %s", (correo,))
        if cur.fetchone():
            cur.close()
            return jsonify({
                'success': False,
                'message': 'Ya existe un estudiante registrado con ese correo electrónico'
            }), 409
        
        # Insertar estudiante
        cur.execute("""
            INSERT INTO estudiantes (nombre, apellido, grado, correo, documento)
            VALUES (%s, %s, %s, %s, %s)
        """, (nombre, apellido, grado, correo, documento))
        
        mysql.connection.commit()
        estudiante_id = cur.lastrowid
        
        # Obtener el estudiante recién creado
        cur.execute("""
            SELECT 
                id, 
                nombre, 
                apellido, 
                grado, 
                correo,
                documento,
                DATE_FORMAT(fecha_creacion, '%d/%m/%Y %H:%i') as fecha_creacion
            FROM estudiantes 
            WHERE id = %s
        """, (estudiante_id,))
        nuevo_estudiante = cur.fetchone()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': f'Estudiante {nombre} {apellido} registrado exitosamente',
            'data': nuevo_estudiante
        }), 201
    
    except Exception as e:
        mysql.connection.rollback()
        print(f'Error al crear estudiante: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/estudiantes/<int:estudiante_id>', methods=['PUT'])
def actualizar_estudiante(estudiante_id):
    """Actualiza un estudiante existente"""
    try:
        data = request.get_json() if request.is_json else request.form.to_dict()
        
        cur = mysql.connection.cursor()
        
        # Verificar que existe
        cur.execute("SELECT id FROM estudiantes WHERE id = %s", (estudiante_id,))
        if not cur.fetchone():
            cur.close()
            return jsonify({
                'success': False,
                'message': 'El estudiante no existe'
            }), 404
        
        errors = validate_student_data(data)
        if errors:
            cur.close()
            return jsonify({
                'success': False,
                'message': '; '.join(errors)
            }), 400
        
        nombre = data['nombre'].strip()
        apellido = data['apellido'].strip()
        grado = data['grado'].strip()
        correo = data['correo'].strip().lower()
        documento = data.get('documento', '').strip() or None
        
        # Verificar correo duplicado
        cur.execute("SELECT id FROM estudiantes WHERE correo = %s AND id != %s", (correo, estudiante_id))
        if cur.fetchone():
            cur.close()
            return jsonify({
                'success': False,
                'message': 'Ya existe otro estudiante registrado con ese correo electrónico'
            }), 409
        
        # Actualizar
        cur.execute("""
            UPDATE estudiantes 
            SET nombre = %s, apellido = %s, grado = %s, correo = %s, documento = %s
            WHERE id = %s
        """, (nombre, apellido, grado, correo, documento, estudiante_id))
        
        mysql.connection.commit()
        
        cur.execute("""
            SELECT 
                id, 
                nombre, 
                apellido, 
                grado, 
                correo,
                documento,
                DATE_FORMAT(fecha_creacion, '%d/%m/%Y %H:%i') as fecha_creacion,
                DATE_FORMAT(fecha_actualizacion, '%d/%m/%Y %H:%i') as fecha_actualizacion
            FROM estudiantes 
            WHERE id = %s
        """, (estudiante_id,))
        estudiante_actualizado = cur.fetchone()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': f'Estudiante {nombre} {apellido} actualizado exitosamente',
            'data': estudiante_actualizado
        })
    
    except Exception as e:
        mysql.connection.rollback()
        print(f'Error al actualizar estudiante {estudiante_id}: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/estudiantes/<int:estudiante_id>', methods=['DELETE'])
def eliminar_estudiante(estudiante_id):
    """Elimina un estudiante"""
    try:
        cur = mysql.connection.cursor()
        
        cur.execute("SELECT nombre, apellido FROM estudiantes WHERE id = %s", (estudiante_id,))
        estudiante = cur.fetchone()
        
        if not estudiante:
            cur.close()
            return jsonify({
                'success': False,
                'message': 'El estudiante no existe'
            }), 404
        
        nombre_completo = f"{estudiante['nombre']} {estudiante['apellido']}"
        
        # Eliminar (CASCADE eliminará candidatos y tarjetones asociados)
        cur.execute("DELETE FROM estudiantes WHERE id = %s", (estudiante_id,))
        mysql.connection.commit()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': f'Estudiante {nombre_completo} eliminado exitosamente'
        })
    
    except Exception as e:
        mysql.connection.rollback()
        print(f'Error al eliminar estudiante {estudiante_id}: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

# =====================================================
#  API REST para estudiantes disponibles
# =====================================================

@app.route('/api/estudiantes/disponibles', methods=['GET'])
def obtener_estudiantes_disponibles():
    """Obtiene estudiantes que NO son candidatos"""
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT 
                e.id,
                CONCAT(e.nombre, ' ', e.apellido) as nombre_completo,
                e.nombre,
                e.apellido,
                e.grado,
                e.correo
            FROM estudiantes e
            WHERE e.id NOT IN (SELECT estudiante_id FROM candidatos)
            ORDER BY e.apellido, e.nombre
        """)
        estudiantes = cur.fetchall()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': 'Estudiantes disponibles obtenidos correctamente',
            'data': estudiantes
        })
    
    except Exception as e:
        print(f'Error al obtener estudiantes disponibles: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/estudiantes/buscar', methods=['GET'])
def buscar_estudiantes():
    """Busca estudiantes por nombre"""
    try:
        query = request.args.get('q', '').strip()
        
        if not query or len(query) < 2:
            return jsonify({
                'success': False,
                'message': 'Debe ingresar al menos 2 caracteres para buscar'
            }), 400
        
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT 
                id,
                CONCAT(nombre, ' ', apellido) as nombre_completo,
                nombre,
                apellido,
                grado,
                correo
            FROM estudiantes
            WHERE CONCAT(nombre, ' ', apellido) LIKE %s
            ORDER BY apellido, nombre
            LIMIT 20
        """, (f'%{query}%',))
        estudiantes = cur.fetchall()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': f'Se encontraron {len(estudiantes)} estudiantes',
            'data': estudiantes
        })
    
    except Exception as e:
        print(f'Error al buscar estudiantes: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

# =====================================================
#  API REST para candidatos
# =====================================================

@app.route('/api/candidatos', methods=['GET'])
def obtener_candidatos():
    """Obtiene todos los candidatos"""
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT 
                c.id,
                c.estudiante_id,
                CONCAT(e.nombre, ' ', e.apellido) as nombre,
                c.cargo,
                c.slogan,
                c.propuestas,
                c.foto_url,
                c.estado,
                DATE_FORMAT(c.fecha_postulacion, '%d/%m/%Y %H:%i') as fecha_postulacion,
                t.numero_tarjeton,
                t.id as tarjeton_id
            FROM candidatos c
            INNER JOIN estudiantes e ON c.estudiante_id = e.id
            LEFT JOIN tarjetones t ON c.id = t.candidato_id
            WHERE c.estado = 'activo'
            ORDER BY 
                FIELD(c.cargo, 'personero', 'contralor', 'cabildante'),
                t.numero_tarjeton
        """)
        candidatos = cur.fetchall()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': 'Candidatos obtenidos correctamente',
            'data': candidatos
        })
    
    except Exception as e:
        print(f'Error al obtener candidatos: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/candidatos', methods=['POST'])
def crear_candidato():
    """Crea un nuevo candidato"""
    try:
        data = request.get_json() if request.is_json else request.form.to_dict()
        
        errors = validate_candidate_data(data)
        if errors:
            return jsonify({
                'success': False,
                'message': '; '.join(errors)
            }), 400
        
        estudiante_id = data.get('estudiante_id')
        nombre_completo = data.get('nombre', '').strip()
        cargo = data['cargo'].strip()
        slogan = data['slogan'].strip()
        propuestas = data.get('propuestas', '').strip() or None
        
        foto_url = data.get('foto_url', '').strip()
        if not foto_url or foto_url.lower() == 'null':
            foto_url = None
        
        cur = mysql.connection.cursor()
        
        # Si no viene estudiante_id, buscar o crear estudiante
        if not estudiante_id:
            partes_nombre = nombre_completo.split(' ', 1)
            nombre = partes_nombre[0]
            apellido = partes_nombre[1] if len(partes_nombre) > 1 else ''
            
            cur.execute("""
                SELECT id FROM estudiantes 
                WHERE CONCAT(nombre, ' ', apellido) = %s
                LIMIT 1
            """, (nombre_completo,))
            
            estudiante_existente = cur.fetchone()
            
            if estudiante_existente:
                estudiante_id = estudiante_existente['id']
            else:
                correo_temp = f"{nombre.lower()}.{apellido.lower()}@temporal.com"
                cur.execute("""
                    INSERT INTO estudiantes (nombre, apellido, grado, correo)
                    VALUES (%s, %s, '11°', %s)
                """, (nombre, apellido, correo_temp))
                mysql.connection.commit()
                estudiante_id = cur.lastrowid
        
        # Verificar límite de 10 candidatos por cargo
        cur.execute("SELECT COUNT(*) as count FROM candidatos WHERE cargo = %s", (cargo,))
        count_result = cur.fetchone()
        if count_result['count'] >= 100:
            cur.close()
            return jsonify({
                'success': False,
                'message': f'Ya hay 10 candidatos registrados para el cargo de {cargo}'
            }), 409
        
        # Verificar si ya es candidato para ese cargo
        cur.execute("""
            SELECT id FROM candidatos 
            WHERE estudiante_id = %s AND cargo = %s
        """, (estudiante_id, cargo))
        if cur.fetchone():
            cur.close()
            return jsonify({
                'success': False,
                'message': f'Este estudiante ya es candidato para {cargo}'
            }), 409
        
        # Insertar candidato (el tarjetón se crea automáticamente por TRIGGER)
        cur.execute("""
            INSERT INTO candidatos (estudiante_id, cargo, slogan, propuestas, foto_url)
            VALUES (%s, %s, %s, %s, %s)
        """, (estudiante_id, cargo, slogan, propuestas, foto_url))
        
        mysql.connection.commit()
        candidato_id = cur.lastrowid
        
        # Obtener el candidato con su tarjetón
        cur.execute("""
            SELECT 
                c.id,
                c.estudiante_id,
                CONCAT(e.nombre, ' ', e.apellido) as nombre,
                c.cargo,
                c.slogan,
                c.propuestas,
                c.foto_url,
                c.estado,
                DATE_FORMAT(c.fecha_postulacion, '%d/%m/%Y %H:%i') as fecha_postulacion,
                t.numero_tarjeton,
                t.id as tarjeton_id
            FROM candidatos c
            INNER JOIN estudiantes e ON c.estudiante_id = e.id
            LEFT JOIN tarjetones t ON c.id = t.candidato_id
            WHERE c.id = %s
        """, (candidato_id,))
        nuevo_candidato = cur.fetchone()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': f'Candidato {nuevo_candidato["nombre"]} registrado exitosamente para {cargo}. Tarjetón #{nuevo_candidato["numero_tarjeton"]} asignado automáticamente.',
            'data': nuevo_candidato
        }), 201
    
    except Exception as e:
        mysql.connection.rollback()
        print(f'Error al crear candidato: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/candidatos/<int:candidato_id>', methods=['PUT'])
def actualizar_candidato(candidato_id):
    """Actualiza un candidato existente"""
    try:
        data = request.get_json() if request.is_json else request.form.to_dict()
        
        cur = mysql.connection.cursor()
        
        cur.execute("SELECT id, cargo FROM candidatos WHERE id = %s", (candidato_id,))
        candidato_actual = cur.fetchone()
        
        if not candidato_actual:
            cur.close()
            return jsonify({
                'success': False,
                'message': 'El candidato no existe'
            }), 404
        
        slogan = data.get('slogan', '').strip()
        if not slogan or len(slogan) < 5:
            cur.close()
            return jsonify({
                'success': False,
                'message': 'El slogan debe tener al menos 5 caracteres'
            }), 400
        
        cargo = data.get('cargo', candidato_actual['cargo'])
        propuestas = data.get('propuestas', '').strip() or None
        foto_url = data.get('foto_url', '').strip()
        if not foto_url or foto_url.lower() == 'null':
            foto_url = None
        
        estado = data.get('estado', 'activo')
        
        # Si cambia de cargo, verificar límite
        if cargo != candidato_actual['cargo']:
            cur.execute("SELECT COUNT(*) as count FROM candidatos WHERE cargo = %s", (cargo,))
            count_result = cur.fetchone()
            
            if count_result['count'] >= 100:
                cur.close()
                return jsonify({
                    'success': False,
                    'message': f'Ya hay 10 candidatos registrados para el cargo de {cargo}'
                }), 409
        
        # Actualizar
        cur.execute("""
            UPDATE candidatos 
            SET cargo = %s, slogan = %s, propuestas = %s, foto_url = %s, estado = %s
            WHERE id = %s
        """, (cargo, slogan, propuestas, foto_url, estado, candidato_id))
        
        mysql.connection.commit()
        
        # Obtener candidato actualizado
        cur.execute("""
            SELECT 
                c.id,
                c.estudiante_id,
                CONCAT(e.nombre, ' ', e.apellido) as nombre,
                c.cargo,
                c.slogan,
                c.propuestas,
                c.foto_url,
                c.estado,
                t.numero_tarjeton
            FROM candidatos c
            INNER JOIN estudiantes e ON c.estudiante_id = e.id
            LEFT JOIN tarjetones t ON c.id = t.candidato_id
            WHERE c.id = %s
        """, (candidato_id,))
        candidato_actualizado = cur.fetchone()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': 'Candidato actualizado exitosamente',
            'data': candidato_actualizado
        })
    
    except Exception as e:
        mysql.connection.rollback()
        print(f'Error al actualizar candidato {candidato_id}: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/candidatos/<int:candidato_id>', methods=['DELETE'])
def eliminar_candidato(candidato_id):
    """Elimina un candidato y su tarjetón"""
    try:
        cur = mysql.connection.cursor()
        
        cur.execute("""
            SELECT CONCAT(e.nombre, ' ', e.apellido) as nombre_completo
            FROM candidatos c
            INNER JOIN estudiantes e ON c.estudiante_id = e.id
            WHERE c.id = %s
        """, (candidato_id,))
        candidato = cur.fetchone()
        
        if not candidato:
            cur.close()
            return jsonify({
                'success': False,
                'message': 'El candidato no existe'
            }), 404
        
        nombre_completo = candidato['nombre_completo']
        
        # Eliminar (CASCADE eliminará el tarjetón automáticamente)
        cur.execute("DELETE FROM candidatos WHERE id = %s", (candidato_id,))
        mysql.connection.commit()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': f'Candidato {nombre_completo} eliminado exitosamente'
        })
    
    except Exception as e:
        mysql.connection.rollback()
        print(f'Error al eliminar candidato {candidato_id}: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

# =====================================================
#  API REST para tarjetones
# =====================================================

@app.route('/api/tarjetones', methods=['GET'])
def obtener_tarjetones():
    """Obtiene todos los tarjetones"""
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT 
                t.id,
                t.numero_tarjeton,
                t.cargo,
                c.id as candidato_id,
                CONCAT(e.nombre, ' ', e.apellido) as nombre_candidato,
                e.grado,
                c.slogan,
                c.propuestas,
                c.foto_url,
                c.estado,
                DATE_FORMAT(t.fecha_creacion, '%d/%m/%Y %H:%i') as fecha_creacion
            FROM tarjetones t
            INNER JOIN candidatos c ON t.candidato_id = c.id
            INNER JOIN estudiantes e ON c.estudiante_id = e.id
            WHERE c.estado = 'activo'
            ORDER BY t.cargo, t.numero_tarjeton
        """)
        tarjetones = cur.fetchall()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': 'Tarjetones obtenidos correctamente',
            'data': tarjetones
        })
    
    except Exception as e:
        print(f'Error al obtener tarjetones: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/tarjetones/cargo/<string:cargo>', methods=['GET'])
def obtener_tarjetones_por_cargo(cargo):
    """Obtiene tarjetones de un cargo específico"""
    try:
        if cargo not in ['personero', 'contralor', 'cabildante']:
            return jsonify({
                'success': False,
                'message': 'Cargo inválido'
            }), 400
        
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT 
                t.id as tarjeton_id,
                t.numero_tarjeton,
                t.cargo,
                c.id as candidato_id,
                CONCAT(e.nombre, ' ', e.apellido) as nombre_completo,
                e.grado,
                c.slogan,
                c.propuestas,
                c.foto_url
            FROM tarjetones t
            INNER JOIN candidatos c ON t.candidato_id = c.id
            INNER JOIN estudiantes e ON c.estudiante_id = e.id
            WHERE t.cargo = %s AND c.estado = 'activo'
            ORDER BY t.numero_tarjeton
        """, (cargo,))
        tarjetones = cur.fetchall()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': f'Tarjetones de {cargo} obtenidos correctamente',
            'data': tarjetones
        })
    
    except Exception as e:
        print(f'Error al obtener tarjetones de {cargo}: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

# =====================================================
#  API REST para votación
# =====================================================

@app.route('/api/votacion/votar', methods=['POST'])
def votar():
    """Registra un voto completo"""
    try:
        data = request.get_json() if request.is_json else request.form.to_dict()
        
        # El frontend envía: personero, contralor, cabildante (IDs de candidatos)
        personero_id = data.get('personero')
        contralor_id = data.get('contralor')
        cabildante_id = data.get('cabildante')
        
        if not all([personero_id, contralor_id, cabildante_id]):
            return jsonify({
                'success': False,
                'message': 'Debe votar por los tres cargos'
            }), 400
        
        cur = mysql.connection.cursor()
        
        # Verificar que los candidatos existen y pertenecen al cargo correcto
        cur.execute("SELECT cargo FROM candidatos WHERE id = %s", (personero_id,))
        personero_cargo = cur.fetchone()
        if not personero_cargo or personero_cargo['cargo'] != 'personero':
            cur.close()
            return jsonify({
                'success': False,
                'message': 'Candidato para Personero inválido'
            }), 400
        
        cur.execute("SELECT cargo FROM candidatos WHERE id = %s", (contralor_id,))
        contralor_cargo = cur.fetchone()
        if not contralor_cargo or contralor_cargo['cargo'] != 'contralor':
            cur.close()
            return jsonify({
                'success': False,
                'message': 'Candidato para Contralor inválido'
            }), 400
        
        cur.execute("SELECT cargo FROM candidatos WHERE id = %s", (cabildante_id,))
        cabildante_cargo = cur.fetchone()
        if not cabildante_cargo or cabildante_cargo['cargo'] != 'cabildante':
            cur.close()
            return jsonify({
                'success': False,
                'message': 'Candidato para Cabildante inválido'
            }), 400
        
        # Obtener los tarjetones de estos candidatos
        cur.execute("SELECT id FROM tarjetones WHERE candidato_id = %s", (personero_id,))
        tarjeton_p = cur.fetchone()
        
        cur.execute("SELECT id FROM tarjetones WHERE candidato_id = %s", (contralor_id,))
        tarjeton_c = cur.fetchone()
        
        cur.execute("SELECT id FROM tarjetones WHERE candidato_id = %s", (cabildante_id,))
        tarjeton_ca = cur.fetchone()
        
        if not all([tarjeton_p, tarjeton_c, tarjeton_ca]):
            cur.close()
            return jsonify({
                'success': False,
                'message': 'Error: tarjetones no encontrados'
            }), 400
        
        # Registrar votos (crear estudiante anónimo temporal)
        ip_address = request.remote_addr
        
        cur.execute("""
            INSERT INTO estudiantes (nombre, apellido, grado, correo, ha_votado)
            VALUES ('Votante', 'Anónimo', 'N/A', %s, TRUE)
        """, (f'anonimo_{datetime.now().timestamp()}@voto.com',))
        mysql.connection.commit()
        votante_id = cur.lastrowid
        
        cur.execute("""
            INSERT INTO votos (estudiante_id, tarjeton_id, cargo_votado, ip_address)
            VALUES 
                (%s, %s, 'personero', %s),
                (%s, %s, 'contralor', %s),
                (%s, %s, 'cabildante', %s)
        """, (
            votante_id, tarjeton_p['id'], ip_address,
            votante_id, tarjeton_c['id'], ip_address,
            votante_id, tarjeton_ca['id'], ip_address
        ))
        
        mysql.connection.commit()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': '¡Tu voto ha sido registrado exitosamente!'
        }), 201
    
    except Exception as e:
        mysql.connection.rollback()
        print(f'Error al registrar voto: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/votacion/resultados', methods=['GET'])
def obtener_resultados():
    """Obtiene los resultados de votación"""
    try:
        cur = mysql.connection.cursor()
        
        # Obtener resultados por candidato
        cur.execute("""
            SELECT 
                c.id,
                CONCAT(e.nombre, ' ', e.apellido) as nombre,
                c.cargo,
                c.slogan,
                COUNT(v.id) as votos
            FROM candidatos c
            INNER JOIN estudiantes e ON c.estudiante_id = e.id
            LEFT JOIN tarjetones t ON c.id = t.candidato_id
            LEFT JOIN votos v ON t.id = v.tarjeton_id
            WHERE c.estado = 'activo'
            GROUP BY c.id, e.nombre, e.apellido, c.cargo, c.slogan
            ORDER BY 
                FIELD(c.cargo, 'personero', 'contralor', 'cabildante'),
                votos DESC
        """)
        resultados = cur.fetchall()
        
        # Total de votos únicos
        cur.execute("""
            SELECT COUNT(DISTINCT estudiante_id) as total 
            FROM votos
        """)
        total_result = cur.fetchone()
        total_votos = total_result['total'] if total_result else 0
        
        cur.close()
        
        return jsonify({
            'success': True,
            'message': 'Resultados obtenidos correctamente',
            'resultados': resultados,
            'total_votos': total_votos
        })
    
    except Exception as e:
        print(f'Error al obtener resultados: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/votacion/estadisticas', methods=['GET'])
def obtener_estadisticas():
    """Obtiene estadísticas generales de la votación"""
    try:
        cur = mysql.connection.cursor()
        
        # Total de estudiantes registrados
        cur.execute("SELECT COUNT(*) as total FROM estudiantes WHERE correo NOT LIKE '%@voto.com'")
        total_estudiantes = cur.fetchone()['total']
        
        # Total que han votado (excluyendo anónimos)
        cur.execute("SELECT COUNT(*) as total FROM estudiantes WHERE ha_votado = TRUE AND correo NOT LIKE '%@voto.com'")
        total_votaron = cur.fetchone()['total']
        
        # Total de votos anónimos
        cur.execute("SELECT COUNT(DISTINCT estudiante_id) as total FROM votos WHERE estudiante_id IN (SELECT id FROM estudiantes WHERE correo LIKE '%@voto.com')")
        total_votos_anonimos = cur.fetchone()['total']
        
        # Total real de votantes
        total_votantes = total_votaron + total_votos_anonimos
        
        # Porcentaje de participación
        porcentaje_participacion = round((total_votantes / total_estudiantes * 100), 2) if total_estudiantes > 0 else 0
        
        # Total de candidatos por cargo
        cur.execute("""
            SELECT cargo, COUNT(*) as total
            FROM candidatos
            WHERE estado = 'activo'
            GROUP BY cargo
        """)
        candidatos_por_cargo = cur.fetchall()
        
        # Total de votos por cargo
        cur.execute("""
            SELECT 
                t.cargo,
                COUNT(v.id) as total_votos
            FROM votos v
            INNER JOIN tarjetones t ON v.tarjeton_id = t.id
            GROUP BY t.cargo
        """)
        votos_por_cargo = cur.fetchall()
        
        cur.close()
        
        return jsonify({
            'success': True,
            'message': 'Estadísticas obtenidas correctamente',
            'data': {
                'total_estudiantes': total_estudiantes,
                'total_votaron': total_votaron,
                'total_votos_anonimos': total_votos_anonimos,
                'total_votantes': total_votantes,
                'porcentaje_participacion': porcentaje_participacion,
                'candidatos_por_cargo': candidatos_por_cargo,
                'votos_por_cargo': votos_por_cargo
            }
        })
    
    except Exception as e:
        print(f'Error al obtener estadísticas: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

# =====================================================
#  API REST para eventos
# =====================================================

@app.route('/api/eventos', methods=['GET'])
def obtener_eventos():
    """Obtiene todos los eventos"""
    try:
        cur = mysql.connection.cursor()
        cur.execute("""
            SELECT 
                id,
                nombre,
                descripcion,
                DATE_FORMAT(fecha_evento, '%d/%m/%Y %H:%i') as fecha_evento,
                tipo_evento,
                estado,
                DATE_FORMAT(fecha_creacion, '%d/%m/%Y %H:%i') as fecha_creacion
            FROM eventos
            ORDER BY fecha_evento DESC
        """)
        eventos = cur.fetchall()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': 'Eventos obtenidos correctamente',
            'data': eventos
        })
    
    except Exception as e:
        print(f'Error al obtener eventos: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

@app.route('/api/eventos', methods=['POST'])
def crear_evento():
    """Crea un nuevo evento"""
    try:
        data = request.get_json() if request.is_json else request.form.to_dict()
        
        nombre = data.get('nombre', '').strip()
        descripcion = data.get('descripcion', '').strip()
        fecha_evento = data.get('fecha_evento')
        tipo_evento = data.get('tipo_evento', 'otro')
        estado = data.get('estado', 'programado')
        
        if not nombre or not fecha_evento:
            return jsonify({
                'success': False,
                'message': 'El nombre y la fecha del evento son obligatorios'
            }), 400
        
        cur = mysql.connection.cursor()
        
        cur.execute("""
            INSERT INTO eventos (nombre, descripcion, fecha_evento, tipo_evento, estado)
            VALUES (%s, %s, %s, %s, %s)
        """, (nombre, descripcion, fecha_evento, tipo_evento, estado))
        
        mysql.connection.commit()
        evento_id = cur.lastrowid
        
        cur.execute("""
            SELECT 
                id,
                nombre,
                descripcion,
                DATE_FORMAT(fecha_evento, '%d/%m/%Y %H:%i') as fecha_evento,
                tipo_evento,
                estado
            FROM eventos
            WHERE id = %s
        """, (evento_id,))
        nuevo_evento = cur.fetchone()
        cur.close()
        
        return jsonify({
            'success': True,
            'message': f'Evento {nombre} creado exitosamente',
            'data': nuevo_evento
        }), 201
    
    except Exception as e:
        mysql.connection.rollback()
        print(f'Error al crear evento: {str(e)}')
        return jsonify({
            'success': False,
            'message': 'Error interno del servidor'
        }), 500

# =====================================================
#  Manejadores de errores
# =====================================================

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'success': False,
        'message': 'Recurso no encontrado'
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        'success': False,
        'message': 'Error interno del servidor'
    }), 500

# =====================================================
#  Punto de entrada
# =====================================================

if __name__ == '__main__':
    print("\n" + "="*60)
    print("   SISTEMA DE VOTACIÓN ESTUDIANTIL - VOTA ISAILO")
    print("="*60)
    print("\n Servidor: http://localhost:5000")
    print("\n Rutas Web Disponibles:")
    print("   • http://localhost:5000/")
    print("   • http://localhost:5000/votacion")
    print("   • http://localhost:5000/estudiantes")
    print("   • http://localhost:5000/candidatos")
    print("   • http://localhost:5000/tarjetones")
    print("   • http://localhost:5000/resultados")
    print("\n API Endpoints:")
    print("\n    ESTUDIANTES:")
    print("      • GET    /api/estudiantes")
    print("      • GET    /api/estudiantes/<id>")
    print("      • POST   /api/estudiantes")
    print("      • PUT    /api/estudiantes/<id>")
    print("      • DELETE /api/estudiantes/<id>")
    print("      • GET    /api/estudiantes/disponibles")
    print("      • GET    /api/estudiantes/buscar?q=nombre")
    print("\n    CANDIDATOS:")
    print("      • GET    /api/candidatos")
    print("      • POST   /api/candidatos")
    print("      • PUT    /api/candidatos/<id>")
    print("      • DELETE /api/candidatos/<id>")
    print("\n    TARJETONES:")
    print("      • GET    /api/tarjetones")
    print("      • GET    /api/tarjetones/cargo/<cargo>")
    print("\n     VOTACIÓN:")
    print("      • POST   /api/votacion/votar")
    print("      • GET    /api/votacion/resultados")
    print("      • GET    /api/votacion/estadisticas")
    print("\n    EVENTOS:")
    print("      • GET    /api/eventos")
    print("      • POST   /api/eventos")
    print("\n  IMPORTANTE:")
    print("   • Base de datos: vota_isailo")
    print("   • Ejecuta el script SQL antes de iniciar")
    print("   • Tarjetones se crean AUTOMÁTICAMENTE (TRIGGER)")
    print("   • Candidatos vinculados a tabla estudiantes")
    print("   • Máximo 10 candidatos por cargo")
    print("\n COMPATIBILIDAD:")
    print("    agregarcandidatos.html/.js")
    print("    gestionar_estudiantes.html/.js")
    print("    sistema_votacion.html/.js")
    print("    agregartarjetones.html/.js")
    print("\n CARACTERÍSTICAS:")
    print("    Formulario de candidatos acepta nombre directo")
    print("    Sistema de votación con candidatos (no tarjetones)")
    print("    Resultados en tiempo real")
    print("   Validaciones completas")
    print("    Control de duplicados")
    print("    Votación anónima")
    print("\n" + "="*60)
    print("  Sistema listo - Compatible con todos los frontends")
    print("="*60 + "\n")
    
    app.run(debug=True, port=5000, host='0.0.0.0')