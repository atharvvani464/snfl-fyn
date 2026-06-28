from statistics import mean


def generate_forecast(values: list[float]) -> dict[str, float]:
    if not values:
        return {"predicted_value": 0.0}
    return {"predicted_value": float(mean(values))}


if __name__ == "__main__":
    print(generate_forecast([1.0, 2.0, 3.0]))
