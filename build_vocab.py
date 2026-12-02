"""Build vocabulary.json from the editable vocabulary catalogue."""

import json
from pathlib import Path


LEVELS = ("A1", "A2", "B1", "B2")


def main():
    root = Path(__file__).resolve().parent
    source = json.loads((root / "vocabulary-full.json").read_text(encoding="utf-8"))
    category_indexes = {
        category["id"]: index for index, category in enumerate(source["categories"])
    }

    if len(category_indexes) != len(source["categories"]):
        raise ValueError("Duplicate deck ID")
    if len({card["id"] for card in source["cards"]}) != len(source["cards"]):
        raise ValueError("Duplicate card ID")
    if {category["level"] for category in source["categories"]} != set(LEVELS):
        raise ValueError("The catalogue must include A1, A2, B1 and B2")

    categories = [
        [category["id"], category["name"], category["emoji"], category["group"], category["level"]]
        for category in source["categories"]
    ]
    cards = [
        [
            card["id"],
            card["fr"],
            card["en"],
            card.get("gender", ""),
            card.get("type", ""),
            card.get("pron", ""),
            card.get("note", ""),
            category_indexes[card["cat"]],
        ]
        for card in source["cards"]
    ]

    data = json.dumps(
        {"cats": categories, "cards": cards}, ensure_ascii=False, separators=(",", ":")
    )
    (root / "vocabulary.json").write_text(data, encoding="utf-8")
    print(f"Wrote {len(cards)} cards in {len(categories)} categories.")


if __name__ == "__main__":
    main()
