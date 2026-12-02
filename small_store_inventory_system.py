"""Small Store Inventory System (#12), command-line Python version."""

import json
from pathlib import Path

DATA_FILE = Path(__file__).with_name("small_store_inventory.json")


def load_products():
    try:
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (OSError, json.JSONDecodeError):
        return []


def save_products(products):
    DATA_FILE.write_text(json.dumps(products, indent=2), encoding="utf-8")


def show_products(products, search=""):
    matches = [p for p in products if search.lower() in (p["name"] + " " + p["category"]).lower()]
    if not matches:
        print("No matching products.")
        return
    print("\nINVENTORY")
    for index, product in enumerate(matches, 1):
        value = product["quantity"] * product["unit_cost"]
        status = "OUT OF STOCK" if product["quantity"] == 0 else "LOW STOCK" if product["quantity"] <= 5 else "In stock"
        print(f"{index}. {product['name']} ({product['category']}) | Qty: {product['quantity']} | Unit cost: PHP {product['unit_cost']:,.2f} | Stock value: PHP {value:,.2f} | {status}")


def main():
    products = load_products()
    while True:
        stock_value = sum(p["quantity"] * p["unit_cost"] for p in products)
        print(f"\nSMALL STORE INVENTORY — {len(products)} products — Total stock value: PHP {stock_value:,.2f}")
        print("1. Add product  2. View/search products  3. Update quantity  4. Delete product  5. Exit")
        choice = input("Choose an option: ").strip()
        if choice == "1":
            name = input("Product name: ").strip()
            category = input("Category (optional): ").strip() or "General"
            try:
                quantity = int(input("Starting quantity: "))
                cost = float(input("Unit cost: PHP "))
                if not name or quantity < 0 or cost < 0:
                    raise ValueError
            except ValueError:
                print("Enter a name, whole-number quantity of zero or more, and non-negative unit cost.")
                continue
            existing = next((p for p in products if p["name"].lower() == name.lower()), None)
            if existing:
                existing["quantity"] += quantity
                existing["unit_cost"] = cost
                existing["category"] = category
                print("Existing product updated; quantity added to its stock.")
            else:
                products.append({"name": name, "category": category, "quantity": quantity, "unit_cost": cost})
                print("Product added.")
            save_products(products)
        elif choice == "2":
            query = input("Search name/category, or Enter for all: ").strip()
            show_products(products, query)
        elif choice in ("3", "4"):
            show_products(products)
            if not products:
                continue
            try:
                index = int(input("Product number: ")) - 1
                product = products[index]
            except (ValueError, IndexError):
                print("That product number is not in the inventory.")
                continue
            if choice == "3":
                try:
                    amount = int(input("Quantity change (use a negative number to reduce stock): "))
                    if product["quantity"] + amount < 0:
                        print("Stock quantity cannot go below zero.")
                        continue
                except ValueError:
                    print("Enter a whole number.")
                    continue
                product["quantity"] += amount
                save_products(products)
                print(f"Updated stock for {product['name']}.")
            else:
                confirm = input(f"Delete {product['name']}? (y/n): ").strip().lower()
                if confirm == "y":
                    products.pop(index)
                    save_products(products)
                    print("Product deleted.")
        elif choice == "5":
            print("Goodbye!")
            break
        else:
            print("Choose a number from 1 to 5.")


if __name__ == "__main__":
    main()
