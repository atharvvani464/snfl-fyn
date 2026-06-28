from statistics import mean


def forecast(values: list[float]) -> float:
    if not values:
        return 0.0
    return mean(values)


if __name__ == "__main__":
    print(forecast([1.0, 2.0, 3.0]))
