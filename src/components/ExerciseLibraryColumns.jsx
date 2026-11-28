import { useState } from "react";
import {
  DragDropContext,
  Droppable,
  Draggable,
} from "@hello-pangea/dnd";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import ExerciseEditModal from "./ExerciseEditModal";

export default function ExerciseLibraryColumns({
  exercises,
  setExercises,
  categoryOrder,
  setCategoryOrder,
  exerciseCategories
}) {

  const [editingExercise, setEditingExercise] = useState(null);
  const [notification, setNotification] = useState("");

// Handle soft or permanent delete
const handleDeleteExercise = (id) => {
  const exercise = exercises[id];
  if (!exercise) return;

  const isUnassigned = exercise.type.length === 1 && exercise.type[0] === "Unassigned";

  if (!isUnassigned) {
    // Move to Unassigned (soft delete)
    const updatedExercise = { ...exercise, type: ["Unassigned"] };
    setExercises({ ...exercises, [id]: updatedExercise });

    // Update categoryOrder: remove from all categories, add to Unassigned
    const updatedOrder = { ...categoryOrder };
    Object.keys(updatedOrder).forEach((cat) => {
      updatedOrder[cat] = updatedOrder[cat].filter((eid) => eid !== id);
    });
    if (!updatedOrder["Unassigned"]) {
      updatedOrder["Unassigned"] = [];
    }
    updatedOrder["Unassigned"].push(id);

    setCategoryOrder(updatedOrder);
    setNotification(`${exercise.name} moved to Unassigned.`);
    setTimeout(() => setNotification(""), 3000);
  } else {
    // Confirm permanent delete
    const confirmed = window.confirm(`Are you sure you want to permanently delete "${exercise.name}" and all its data? This cannot be undone.`);
    if (!confirmed) return;

    // Fully remove from exercises and categoryOrder
    const updatedExercises = { ...exercises };
    delete updatedExercises[id];
    setExercises(updatedExercises);

    const updatedOrder = { ...categoryOrder };
    Object.keys(updatedOrder).forEach((cat) => {
      updatedOrder[cat] = updatedOrder[cat].filter((eid) => eid !== id);
    });
    setCategoryOrder(updatedOrder);

    setNotification(`${exercise.name} permanently deleted.`);
    setTimeout(() => setNotification(""), 3000);
  }
};


  // Handle drag-and-drop reordering within a category
  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const { source, destination } = result;
    if (source.droppableId !== destination.droppableId || source.index === destination.index) return;

    const category = source.droppableId;
    setCategoryOrder((previous) => {
      const reordered = [...(previous[category] || [])];
      const visibleIndices = reordered.flatMap((id, index) => exercises[id] ? [index] : []);
      const from = visibleIndices[source.index];
      const to = visibleIndices[destination.index];
      if (from === undefined || to === undefined) return previous;

      const [moved] = reordered.splice(from, 1);
      reordered.splice(to, 0, moved);
      return { ...previous, [category]: reordered };
    });
  };

  return (
    <>
      {notification && (
        <div className="fixed top-0 left-0 w-full bg-green-600 text-white text-center py-2 z-50 shadow-md">
          {notification}
        </div>
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
    {Object.keys(categoryOrder)
      .filter((category) => category !== "Rest")
      .map((category) => (
        <div key={category} className="relative bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg">
          <h3 className="text-white text-lg font-bold mb-2">{category}</h3>
          <Droppable droppableId={category}>
            {(provided) => (
              <ul className="relative space-y-2" {...provided.droppableProps} ref={provided.innerRef}>
                {categoryOrder[category].filter((id) => exercises[id]).map((id, index) => {
                  const ex = exercises[id];

                  const exerciseContent = (
                    <div className="flex text-white justify-between items-center w-full">
                      <span>{ex.name}</span>
                      <div className="flex space-x-2">
                        <button onClick={() => setEditingExercise(ex)} className="text-yellow-400">
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDeleteExercise(id)} className="text-red-400">
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );

                  return (
                    <Draggable key={id} draggableId={JSON.stringify([category, id])} index={index}>
                      {(provided) => (
                        <li
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className="draggable flex p-2 border border-gray-700 rounded bg-zinc-800 shadow hover:bg-gray-700 transition-colors w-full"
                        >
                          <span className="text-white mr-2">⋮⋮ </span> {exerciseContent}
                        </li>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </ul>
            )}
          </Droppable>
        </div>
      ))}
  </div>
</DragDropContext>



      {editingExercise && (
        <ExerciseEditModal
          exercise={editingExercise}
          setExercises={setExercises} 
          categoryOrder={categoryOrder}
          setCategoryOrder={setCategoryOrder}
          exerciseCategories={exerciseCategories}
          onClose={() => setEditingExercise(null)}
          onSave={(updatedExercise) => {
            setExercises((prev) => ({ ...prev, [updatedExercise.id]: updatedExercise }));
            setNotification(`${updatedExercise.name} updated successfully!`);
            setTimeout(() => setNotification(""), 3000);
          }}
        />
      )}
    </>
  );
}
