import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { PencilIcon } from "@heroicons/react/24/solid";
import { TrashIcon } from "@heroicons/react/24/solid";
import { getCategoryColor } from "../utils/categoryColors";

export default function CategoryManager({
  setNotification, setCategories, categories, setCategoryOrder, setExercises, schedule, onScheduleChange,
}) {
  const [newCategoryName, setNewCategoryName] = useState("");
  const [error, setError] = useState("");
  const [hasLoadedCategories, setHasLoadedCategories] = useState(false);  // Flag to prevent premature saving

  // Load or initialize defaults on first mount
useEffect(() => {
  const saved = localStorage.getItem("exerciseCategories");
  let loadedCategories = [];

  if (saved) {
    loadedCategories = JSON.parse(saved);

    // ✅ Ensure "Unassigned" exists if it wasn't already saved
    const hasUnassigned = loadedCategories.some(cat => cat.name === "Unassigned");
    if (!hasUnassigned) {
      loadedCategories.unshift({ id: "unassigned", name: "Unassigned" });
    }
  } else {
    // ✅ First-time setup with defaults + Unassigned
    loadedCategories = [
      { id: "unassigned", name: "Unassigned" },
      { id: uuidv4(), name: "Push" },
      { id: uuidv4(), name: "Pull" },
      { id: uuidv4(), name: "Legs" },
      { id: uuidv4(), name: "Freestyle" },
    ];
  }

  setCategories(loadedCategories);
  localStorage.setItem("exerciseCategories", JSON.stringify(loadedCategories));
  setHasLoadedCategories(true);  // Now safe to start saving
}, [setCategories]);

  // Save only when categories have fully loaded
  useEffect(() => {
    if (hasLoadedCategories) {
      localStorage.setItem("exerciseCategories", JSON.stringify(categories));
    }
  }, [categories, hasLoadedCategories]);

  const handleAddCategory = () => {
    const trimmedName = newCategoryName.trim();
    if (!trimmedName) return;

    const alreadyExists = categories.some(
      (cat) => cat.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (alreadyExists) {
      setError("Category already exists");
      setTimeout(() => setError(""), 3000);
      return;
    }

    const newCat = { id: uuidv4(), name: trimmedName };
    setCategories([...categories, newCat]);
    setNewCategoryName("");

    setNotification(`Category "${trimmedName}" added!`);
    setTimeout(() => setNotification(""), 3000);
  };

  function updateSchedule(oldName, newName) {
    const updated = { ...schedule };
    for (const [day, category] of Object.entries(schedule)) {
      if (category === oldName) updated[day] = newName;
    }
    onScheduleChange(updated);
  }

  const handleDeleteCategory = (id) => {
  const deletedCategory = categories.find(cat => cat.id === id);
  const updatedCategories = categories.filter((cat) => cat.id !== id);
  setCategories(updatedCategories);

  updateSchedule(deletedCategory.name, "Rest");

  setNotification(`Category "${deletedCategory.name}" deleted and schedule updated.`);
  setTimeout(() => setNotification(""), 3000);
};

  // Sync schedule when category is renamed
const handleRenameCategory = (id, newName) => {
  const targetCategory = categories.find((cat) => cat.id === id);
  if (!targetCategory) return; // Exit if not found

  const oldName = targetCategory.name;
  if (!newName.trim() || oldName === newName) return;

  if (categories.some(cat => cat.id !== id && cat.name.toLowerCase() === newName.toLowerCase())) {
    setError("Category already exists");
    setTimeout(() => setError(""), 3000);
    return;
  }

  const updatedCategories = categories.map((cat) =>
    cat.id === id ? { ...cat, name: newName } : cat
  );
  setCategories(updatedCategories);

  updateSchedule(oldName, newName);

  setExercises(previous => {
    const updated = { ...previous };
    for (const [exerciseId, exercise] of Object.entries(previous)) {
      if (Array.isArray(exercise.type) && exercise.type.includes(oldName)) {
        updated[exerciseId] = {
          ...exercise,
          type: exercise.type.map(name => name === oldName ? newName : name),
        };
      }
    }
    return updated;
  });

  setCategoryOrder((prevOrder) => {
    if (!prevOrder[oldName]) return prevOrder; // Skip if category isn't used
    const updatedOrder = { ...prevOrder };
    updatedOrder[newName] = updatedOrder[oldName]; // Move exercises to new key
    delete updatedOrder[oldName]; // Remove old key
    return updatedOrder;
  });

  setNotification(`Category renamed to "${newName}"`);
  setTimeout(() => setNotification(""), 3000);
};


const [renameInput, setRenameInput] = useState("");
const [renameTargetId, setRenameTargetId] = useState(null);

  return (
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg">
      <h2 className="text-white text-xl font-bold mb-4">Manage Categories</h2>
      
      <ul className="space-y-2">
  {categories.map((cat) => (
    <li key={cat.id} className="p-2 border border-gray-700 rounded flex justify-between items-center bg-zinc-800 text-white shadow hover:bg-gray-700 transition-colors">
      {renameTargetId === cat.id ? (
        <div className="flex w-full gap-2">
          <input
            aria-label="Category name"
            value={renameInput}
            onChange={(e) => setRenameInput(e.target.value)}
            className="bg-gray-700 text-white border border-gray-600 p-1 rounded"
          />
          <button
            onClick={() => {
              handleRenameCategory(cat.id, renameInput.trim());
              setRenameTargetId(null);
              setRenameInput("");
            }}
            className="text-green-400"
          >
            Save
          </button>
          <button
            onClick={() => {
              setRenameTargetId(null);
              setRenameInput("");
            }}
            className="text-red-400"
          >
            Cancel
          </button>
        </div>
      ) : (
        <>
          <span>{cat.name}</span>
          <div className="flex shrink-0 items-center gap-2">
            <input
              type="color"
              aria-label={`Chart color for ${cat.name}`}
              title={`Chart color for ${cat.name}`}
              value={getCategoryColor(cat.name, cat.color)}
              onChange={(event) => {
                const color = event.target.value;
                setCategories((previous) => previous.map((category) =>
                  category.id === cat.id ? { ...category, color } : category
                ));
              }}
              className="h-8 w-9 cursor-pointer rounded border border-gray-600 bg-zinc-800 p-0.5"
            />
            <button
              aria-label={`Rename ${cat.name}`}
              onClick={() => {
                setRenameTargetId(cat.id);
                setRenameInput(cat.name);
              }}
              className="text-yellow-400"
            >
              <PencilIcon className="h-4 w-4" />
            </button>
            <button
              aria-label={`Delete ${cat.name}`}
              onClick={() => handleDeleteCategory(cat.id)}
              className="text-red-400"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        </>
      )}
    </li>
  ))}
</ul>
<div className="flex space-x-2 mt-6">
        <input
          className="flex-1 bg-zinc-800 text-white border border-gray-600 p-2 rounded"
          type="text"
          placeholder="New Category Name"
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
        />
        <button
          onClick={handleAddCategory}
          className="bg-blue-600 text-white px-3 py-1 rounded"
        >
          Add
        </button>
      </div>
      {error && <div className="text-red-500 text-sm mb-2">{error}</div>}

    </div>
  );
}
