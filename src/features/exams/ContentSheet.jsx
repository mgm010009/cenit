import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore } from '../../data/StoreContext.jsx';
import { CONTENT_STATUS } from '../../data/constants.js';
import { byId } from '../../data/selectors.js';
import { newId } from '../../lib/id.js';
import { Button, IconButton } from '../../ui/Button.jsx';
import { TextField } from '../../ui/Fields.jsx';
import { Sheet, useSheet } from '../../ui/Sheet.jsx';
import { useUI } from '../../ui/UIContext.jsx';

/** Edita un apartado de un examen (con estado) o un contenido del temario de una asignatura. */
export function ContentSheet({ examId, subjectId, id }) {
  const { state, dispatch } = useStore();
  const { confirm } = useUI();
  const { close } = useSheet();
  const parent = examId ? byId(state.exams, examId) : byId(state.subjects, subjectId);
  const [original] = useState(() => (id ? (examId ? parent.contents : parent.topics).find((c) => c.id === id) : null));
  const [text, setText] = useState(original?.text || '');
  const [status, setStatus] = useState(original?.status || 'sin');
  const [error, setError] = useState('');

  const save = () => {
    if (!text.trim()) { setError('Escribe el contenido'); return; }
    const base = { id: id || newId(), text: text.trim() };
    dispatch(examId
      ? { type: 'content/save', examId, content: { ...base, status } }
      : { type: 'topic/save', subjectId, topic: base });
    close();
  };
  const remove = async () => {
    if (!(await confirm({ title: '¿Eliminar este contenido?', text: 'También se quitará de las sesiones en las que lo habías elegido.' }))) return;
    dispatch(examId ? { type: 'content/delete', examId, id } : { type: 'topic/delete', subjectId, id });
    close();
  };

  return (
    <Sheet tone={examId ? 'exam' : 'study'} title={original ? 'Editar contenido' : 'Nuevo contenido'} eyebrow={examId ? parent.title : parent.name} onSubmit={save}
      dirty={text !== (original?.text || '') || status !== (original?.status || 'sin')}
      footer={<>{original && <IconButton icon={Trash2} label="Eliminar contenido" className="icon-danger" onClick={remove} />}<Button type="submit" block>Guardar</Button></>}>
      <TextField label="Contenido" value={text} onChange={setText} error={error} placeholder="Evolución biológica" />
      {examId && (
        <div className="field">
          <span className="field-label">Cómo lo llevas</span>
          <div className="status-options" role="radiogroup" aria-label="Cómo lo llevas">
            {CONTENT_STATUS.map((s) => (
              <button key={s.value} type="button" role="radio" aria-checked={status === s.value} className={`status-option st-${s.value}`} onClick={() => setStatus(s.value)}>
                <i />{s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}
